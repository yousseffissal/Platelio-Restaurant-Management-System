import { useCallback, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { PageHeading, Panel, Loading, ErrorNotice, SuccessNotice, Modal, Field } from "../components/AdminUI";
import { panelStyle, secondaryButton, primaryButton, inputStyle } from "../styles";
import useRequest from "../hooks/useRequest";
import { errorMessage, formatDate, localDate } from "../utils";
import { DataTable } from "../../shared/DataExplorer";
import PeriodFilter from "../../shared/PeriodFilter";
import { getCharges, creerCharge, annulerCharge } from "../../shared/stockApi";
import { chargeLabels, money, currentMonth } from "../../shared/stockFormat";

function ChargeDialog({charge,onClose,onDone}){
  const [form,setForm]=useState(()=>({
    reference:crypto.randomUUID(),
    date:localDate(),
    categorie:"AUTRE",
    libelle:"",
    montant:""
  }));
  const [motif,setMotif]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const change=(key,value)=>setForm(f=>({...f,[key]:value}));
  async function submit(e){
    e.preventDefault();if(busy)return;setBusy(true);setError("");
    try{
      if(charge)await annulerCharge(charge.id,motif.trim());else await creerCharge({
      ...form,
      montant:Number(form.montant),
      libelle:form.libelle.trim()
    });
      onDone(charge?"Charge annulée.":"Charge enregistrée.");
    }
    catch(err){
      setError(errorMessage(err));
      setBusy(false);
    }
  }
  return <Modal title={charge?"Annuler une charge":"Enregistrer une charge"} onClose={onClose} busy={busy}>
    <form onSubmit={submit} className="space-y-4 p-5">
      <ErrorNotice message={error} />
      {charge?<>
        <div className="rounded-xl bg-platelio-subtle p-3">
          <p className="font-bold">
            {charge.libelle}
          </p>
          <p>
            {money(charge.montant)}
          </p>
        </div>
        <Field label="Motif d’annulation">
          <textarea
            required
            maxLength={255}
            rows={3}
            className={inputStyle}
            value={motif}
            onChange={e=>setMotif(e.target.value)}
          />
        </Field>
        <p className="text-sm text-platelio-muted">La charge restera dans l’historique mais sera exclue du calcul de rentabilité.</p>
      </>:<>
        <Field label="Date de la charge">
          <input
            type="date"
            required
            max={localDate()}
            className={inputStyle}
            value={form.date}
            onChange={e=>change("date",e.target.value)}
          />
        </Field>
        <Field label="Catégorie">
          <select
            className={inputStyle}
            value={form.categorie}
            onChange={e=>change("categorie",e.target.value)}
          >
            {Object.entries(chargeLabels).map(([key,label])=><option key={key} value={key}>
          {label}
        </option>)}
          </select>
        </Field>
        <Field label="Libellé">
          <input
            required
            maxLength={255}
            className={inputStyle}
            value={form.libelle}
            onChange={e=>change("libelle",e.target.value)}
          />
        </Field>
        <Field label="Montant (DH)">
          <input
            type="number"
            required
            min="0.01"
            step="0.01"
            max="999999999999.99"
            className={inputStyle}
            value={form.montant}
            onChange={e=>change("montant",e.target.value)}
          />
        </Field>
        <p className="text-sm text-platelio-muted">Ne saisissez pas les achats de matières premières, ni les pertes de stock : ils sont comptabilisés séparément à leur sortie.</p>
      </>}
      <div className="flex justify-end gap-2">
        <button className={secondaryButton} type="button" disabled={busy} onClick={onClose}>Fermer</button>
        <button
          className={primaryButton}
          disabled={busy|| (charge?!motif.trim():!form.libelle.trim()||Number(form.montant)<=0)}
          type="submit"
        >
          {busy?"Enregistrement…":charge?"Confirmer l’annulation":"Enregistrer"}
        </button>
      </div>
    </form>
  </Modal>;
}
export default function Charges(){
  const [period,setPeriod]=useState(currentMonth);
  const [cat,setCat]=useState(""),[statut,setStatut]=useState(""),[dialog,setDialog]=useState(null),[success,setSuccess]=useState("");
  const load=useCallback(signal=>getCharges(period,signal),[period]);
  const req=useRequest(load);
  const all=req.data??[], rows=all.filter(c=>(!cat||c.categorie===cat)&&(!statut||(statut==="ACTIVE"?!c.annuleLe:!!c.annuleLe)));
  const active=rows.filter(c=>!c.annuleLe);
  const total=active.reduce((sum,c)=>sum+Number(c.montant),0);
  const cols=[
    {label:"Date de charge",value:c=>formatDate(c.date)},
    {label:"Catégorie",value:c=>chargeLabels[c.categorie]??c.categorie},
    {label:"Libellé",key:"libelle"},
    {
      label:"Montant (DH)",
      key:"montant",
      render:c=>money(c.montant)
    },
    {
      label:"État",
      value:c=>c.annuleLe?"Annulée":"Enregistrée",
      render:c=><span className={c.annuleLe?"font-semibold text-red-700":"font-semibold text-emerald-700"}>
    {c.annuleLe?"Annulée":"Enregistrée"}
  </span>
    },
    {label:"Enregistré par",key:"responsable"},
    {label:"Annulée par",key:"annulePar"},
    {label:"Motif d’annulation",key:"motifAnnulation"}
  ];
  return <div className="min-w-0 space-y-5">
    <PageHeading
      title="Dépenses et charges"
      description="Charges d’exploitation hors achats de matières premières."
    >
      <button type="button" className={secondaryButton} onClick={req.refresh}><RefreshCw size={17} /> Actualiser</button>
      <button type="button" className={primaryButton} onClick={()=>setDialog({})}><Plus size={18} /> Nouvelle charge</button>
    </PageHeading>
    <SuccessNotice message={success} onDismiss={()=>setSuccess("")} />
    <ErrorNotice message={req.error} retry={req.refresh} />
    <Panel>
      <div className="flex flex-wrap items-end gap-3 p-4">
        <PeriodFilter value={period} onChange={setPeriod} />
        <Field label="Catégorie">
          <select className={inputStyle} value={cat} onChange={e=>setCat(e.target.value)}>
            <option value="">Toutes</option>
            {Object.entries(chargeLabels).map(([k,v])=><option key={k} value={k}>
      {v}
    </option>)}
          </select>
        </Field>
        <Field label="État">
          <select className={inputStyle} value={statut} onChange={e=>setStatut(e.target.value)}>
            <option value="">Tous</option>
            <option value="ACTIVE">Enregistrées</option>
            <option value="ANNUL">Annulées</option>
          </select>
        </Field>
      </div>
    </Panel>
    {req.loading?<Loading/>:req.data&&<>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className={panelStyle+" p-5"}>
          <p className="text-sm text-platelio-muted">Montant des charges enregistrées</p>
          <strong className="mt-2 block text-2xl text-platelio-dark">
            {money(total)}
          </strong>
        </div>
        <div className={panelStyle+" p-5"}>
          <p className="text-sm text-platelio-muted">Nombre de charges actives</p>
          <strong className="mt-2 block text-2xl">
            {active.length}
          </strong>
        </div>
      </div>
      <Panel title="Historique des charges">
        <DataTable
          columns={cols}
          rows={rows}
          exportName="charges-exploitation"
          placeholder="Libellé, catégorie, montant, responsable…"
          actions={c=>!c.annuleLe?<button type="button" className={secondaryButton} onClick={()=>setDialog({charge:c})}>Annuler</button>:"—"}
        />
      </Panel>
    </>}
    {dialog&&<ChargeDialog
      charge={dialog.charge}
      onClose={()=>setDialog(null)}
      onDone={message=>{
      setDialog(null);
      setSuccess(message);
      req.refresh();
    }}
    />}
  </div>;
}
