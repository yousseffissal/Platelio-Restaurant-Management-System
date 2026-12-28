import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CalendarCheck, CheckCircle2, Package, RefreshCw, Trash2 } from "lucide-react";
import { PageHeading, Panel, ErrorNotice, Loading, SuccessNotice, Modal, Field } from "../../admin/components/AdminUI";
import { inputStyle, primaryButton, secondaryButton, panelStyle } from "../../admin/styles";
import { formatDate, errorMessage } from "../../admin/utils";
import useRequest from "../../admin/hooks/useRequest";
import { DataTable } from "../DataExplorer";
import { confirmerControle, declarerPerte, getControle, getControles, getStockLots, retirerLot } from "../stockApi";
import { lossLabels, money, unitMoney, quantity, currentMonth } from "../stockFormat";
import PeriodFilter from "../PeriodFilter";
import { ADMIN_ROUTES as A } from "../../../routers/routePaths";

const etats={PERIME:"À retirer",PROCHE:"Péremption proche",VALIDE:"Disponible"};
function State({value}) {
  return <span
    className={"whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold "+(value==="PERIME"?"bg-red-100 text-red-800":value==="PROCHE"?"bg-amber-100 text-amber-800":"bg-emerald-100 text-emerald-800")}
  >
    {etats[value]}
  </span>;
}
function Stat({label,value,icon:Icon,tone}) {
  return <div className={panelStyle+" flex items-center gap-3 p-4"}>
    <span className={"rounded-xl p-3 "+tone}>
      <Icon size={22} />
    </span>
    <div>
      <p className="text-xs font-semibold text-platelio-muted">
        {label}
      </p>
      <strong className="text-2xl">
        {value}
      </strong>
    </div>
  </div>;
}
function Operation({lot,cuisine,onClose,onDone}) {
  const expired=lot.etat==="PERIME";
  const [q,setQ]=useState(String(lot.quantiteRestante));
  const [categorie,setCategorie]=useState("DETERIORATION");
  const [motif,setMotif]=useState("");
  const [checked,setChecked]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const amount=expired?Number(lot.quantiteRestante):Number(q);
  const valid=Number.isFinite(amount)&&amount>0&&amount<=Number(lot.quantiteRestante);
  async function submit(e) {
    e.preventDefault();
    if(busy||!checked||!valid)return;
    setBusy(true);setError("");
    try {
      if(expired) await retirerLot(lot.id,lot.quantiteRestante);
      else await declarerPerte({
        ingredientId:lot.ingredientId,
        lotId:lot.id,
        quantite:amount,
        quantiteAttendue:lot.quantiteRestante,
        categorie,
        motif:motif.trim()
      });
      onDone(expired?"Retrait physique enregistré.":"Perte enregistrée.");
    } catch(err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }
  return <Modal
    title={expired?"Confirmer le retrait du lot périmé":"Déclarer une perte de stock"}
    busy={busy}
    onClose={onClose}
  >
    <form className="space-y-4 p-5" onSubmit={submit}>
      <ErrorNotice message={error} />
      <div className="rounded-xl border border-platelio-border bg-platelio-subtle p-4">
        <p className="font-bold">{lot.ingredient} · {lot.numeroLot}</p>
        <p className="mt-1 text-sm text-platelio-muted">Restant : {quantity(lot.quantiteRestante,lot.unite)} · Péremption : {lot.datePeremption?formatDate(lot.datePeremption):"Sans date"}</p>
        {!cuisine&&<p className="mt-2 text-sm">Prix d’achat par {lot.unite} : <strong>
          {unitMoney(lot.prixUnitaireAchat)}
        </strong></p>}
      </div>
      {expired?<p className="rounded-xl bg-red-50 p-3 text-sm text-red-900">Le lot doit être écarté physiquement. Cette action enregistre la totalité restante sans supprimer la traçabilité du lot.</p>:<>
        <Field label={`Quantité retirée (${lot.unite})`}>
          <input
            required
            type="number"
            min="0.000001"
            max={lot.quantiteRestante}
            step="0.000001"
            value={q}
            onChange={e=>setQ(e.target.value)}
            className={inputStyle}
          />
        </Field>
        <Field label="Type de perte">
          <select className={inputStyle} value={categorie} onChange={e=>setCategorie(e.target.value)}>
            {Object.entries(lossLabels).filter(([key])=>!["PEREMPTION","ECART_INVENTAIRE"].includes(key)).map(([key,label])=><option key={key} value={key}>
          {label}
        </option>)}
          </select>
        </Field>
        <Field label="Motif">
          <textarea
            required
            maxLength={255}
            rows={3}
            className={inputStyle}
            value={motif}
            onChange={e=>setMotif(e.target.value)}
          />
        </Field>
        <p className="text-xs text-platelio-muted">Uniquement les matières encore présentes dans ce lot. Un ingrédient déjà débité lors de la préparation ne doit pas être retiré une deuxième fois.</p>
      </>}
      {!cuisine&&<div className="flex justify-between gap-2 rounded-xl border border-platelio-border p-3">
        <span>Valeur de la perte</span>
        <strong className="text-red-700">
          {money(lot.prixUnitaireAchat==null?null:amount*Number(lot.prixUnitaireAchat))}
        </strong>
      </div>}
      <label className="flex items-start gap-2 text-sm">
        <input
          className="mt-1"
          type="checkbox"
          checked={checked}
          onChange={e=>setChecked(e.target.checked)}
        />
        <span>Je confirme avoir retiré physiquement cette quantité du stock.</span>
      </label>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={secondaryButton} onClick={onClose} disabled={busy}>Annuler</button>
        <button
          type="submit"
          className={primaryButton}
          disabled={busy||!checked||!valid||!expired&&!motif.trim()}
        >
          {busy?"Enregistrement…":expired?"Confirmer le retrait":"Enregistrer la perte"}
        </button>
      </div>
    </form>
  </Modal>;
}
export default function StockOperations({mode}) {
  const cuisine=mode==="cuisine", control=mode==="control";
  const [period,setPeriod]=useState(currentMonth);
  const load=useCallback(async signal=>{
    const [lots,etat,historique]=await Promise.all([
      getStockLots(signal),
      control?getControle(signal):null,
      control?getControles(period,signal):[]
    ]);
    return {lots,etat,historique};
  },[control,period]);
  const request=useRequest(load);
  const [filter,setFilter]=useState("");
  const [ingredient,setIngredient]=useState("");
  const [selected,setSelected]=useState(null);
  const [checked,setChecked]=useState(false);
  const [observation,setObservation]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");
  const rows=request.data?.lots??[];
  const rank=new Map(), counters=new Map();
  for(const lot of rows) if(lot.etat!=="PERIME"){
    const next=(counters.get(lot.ingredientId)||0)+1;
    counters.set(lot.ingredientId,next);
    rank.set(lot.id,next);
  }
  const visible=rows.filter(l=>(mode!=="alerts"||l.etat!=="VALIDE")&&(!filter||l.etat===filter)&&(!ingredient||String(l.ingredientId)===ingredient));
  const ingredients=[...new Map(rows.map(l=>[l.ingredientId,l.ingredient]))];
  const expired=rows.filter(l=>l.etat==="PERIME");
  const near=rows.filter(l=>l.etat==="PROCHE");
  const etat=request.data?.etat;
  async function confirm() {
    if(busy||!checked||expired.length||etat?.controle)return;
    setBusy(true);setError("");
    try{
      await confirmerControle({fefoConfirme:true,observation:observation.trim()});
      setSuccess("Contrôle quotidien enregistré.");
      request.refresh();
    }
    catch(err){setError(errorMessage(err));}finally{setBusy(false);}
  }
  function done(message){
    setSelected(null);
    setSuccess(message);
    setError("");
    request.refresh();
  }
  const columns=[
    {label:"Ingrédient",key:"ingredient"},{label:"Numéro de lot",key:"numeroLot"},
    {label:"Quantité restante",value:l=>quantity(l.quantiteRestante,l.unite)},
    {label:"Date de péremption",value:l=>l.datePeremption?formatDate(l.datePeremption):"Sans date"},
    {label:"État",value:l=>etats[l.etat],render:l=><State value={l.etat} />},
    {
      label:"Priorité FEFO",
      value:l=>rank.get(l.id)??"—",
      render:l=>rank.has(l.id)?<strong className={rank.get(l.id)===1?"text-platelio-primary":"text-platelio-muted"}>
      {rank.get(l.id)===1?"1 · Priorité":rank.get(l.id)}
    </strong>:"Retirer"
    },
    ...(!cuisine?[{
      label:"Prix d’achat / unité",
      value:l=>l.prixUnitaireAchat??"",
      render:l=>unitMoney(l.prixUnitaireAchat)
    },{
      label:"Valeur restante (DH)",
      value:l=>l.prixUnitaireAchat==null?"":Number(l.prixUnitaireAchat)*Number(l.quantiteRestante),
      render:l=>money(l.prixUnitaireAchat==null?null:Number(l.prixUnitaireAchat)*Number(l.quantiteRestante))
    }]:[])
  ];
  return <div className="min-w-0 space-y-5">
    <PageHeading
      title={control?"Contrôle quotidien":cuisine?"Stock et FEFO":"Alertes et péremptions"}
      description={control?"Vérifiez le stock physique avant le service, retirez les lots périmés et confirmez le rangement FEFO.":cuisine?"Prélevez les lots dans l’ordre indiqué et signalez uniquement les matières réellement retirées.":"Lots périmés restant physiquement en stock et échéances sous trois jours."}
    >
      {!control&&!cuisine&&<Link to={A.STOCK_CONTROL} className={secondaryButton}><CalendarCheck size={18} /> Contrôle quotidien</Link>}
      <button className={secondaryButton} onClick={request.refresh} type="button"><RefreshCw size={17} /> Actualiser</button>
    </PageHeading>
    <ErrorNotice message={request.error} retry={request.refresh} />
    <ErrorNotice message={error} />
    <SuccessNotice message={success} onDismiss={()=>setSuccess("")} />
    {request.loading?<Loading/>:request.data&&<>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Lots périmés à retirer"
          value={expired.length}
          icon={Trash2}
          tone="bg-red-50 text-red-700"
        />
        <Stat
          label="Échéance sous 3 jours"
          value={near.length}
          icon={AlertTriangle}
          tone="bg-amber-50 text-amber-800"
        />
        <Stat
          label="Lots utilisables"
          value={rows.length-expired.length}
          icon={Package}
          tone="bg-emerald-50 text-emerald-700"
        />
      </div>
      {control&&<Panel title={"Contrôle du "+formatDate(etat?.date)}>
        <div className="space-y-3 p-5">
          {etat?.controle?<>
            <p className="flex items-center gap-2 font-semibold text-emerald-800"><CheckCircle2 size={20} /> Confirmé par {etat.controle.responsable} · {formatDate(etat.controle.confirmeLe,true)}</p>
            {etat.controle.observation&&<p className="text-sm">
            {etat.controle.observation}
          </p>}
            {expired.length>0&&<p className="text-sm text-red-700">De nouveaux lots périmés restent à retirer.</p>}
          </>:<>
            {expired.length>0&&<p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">Retirez les {expired.length} lot(s) périmé(s) avant de confirmer.</p>}
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={checked}
                onChange={e=>setChecked(e.target.checked)}
              />
              <span>J’ai vérifié le stock physique, éliminé les lots périmés et placé les échéances les plus proches en premier.</span>
            </label>
            <Field label="Observation (facultative)">
              <textarea
                className={inputStyle}
                rows={2}
                maxLength={500}
                value={observation}
                onChange={e=>setObservation(e.target.value)}
              />
            </Field>
            <button
              className={primaryButton}
              type="button"
              disabled={!checked||!!expired.length||busy}
              onClick={confirm}
            ><CalendarCheck size={18} /> Confirmer le contrôle</button>
          </>}
        </div>
      </Panel>}
      <Panel
        title={mode==="alerts"?"Lots nécessitant une attention":"Lots par ingrédient et ordre FEFO"}
      >
        <div className="flex flex-wrap items-end gap-3 border-b border-platelio-border p-4">
          <Field label="État">
            <select className={inputStyle} value={filter} onChange={e=>setFilter(e.target.value)}>
              <option value="">Tous</option>
              {Object.entries(etats).filter(([key])=>mode!=="alerts"||key!=="VALIDE").map(([key,label])=><option value={key} key={key}>
            {label}
          </option>)}
            </select>
          </Field>
          <Field label="Ingrédient">
            <select
              className={inputStyle}
              value={ingredient}
              onChange={e=>setIngredient(e.target.value)}
            >
              <option value="">Tous</option>
              {ingredients.map(([id,name])=><option value={id} key={id}>
            {name}
          </option>)}
            </select>
          </Field>
        </div>
        <DataTable
          rows={visible}
          columns={columns}
          exportName={cuisine?undefined:"lots-fefo"}
          placeholder="Ingrédient, lot, date…"
          actions={l=>l.etat==="PERIME"?cuisine?<span className="text-xs font-medium text-red-700">Responsable uniquement</span>:<button type="button" className={primaryButton} onClick={()=>setSelected(l)}>Retirer</button>:<button type="button" className={secondaryButton} onClick={()=>setSelected(l)}>Déclarer une perte</button>}
        />
      </Panel>
      {control&&<Panel title="Historique des contrôles">
        <div className="border-b border-platelio-border p-4">
          <PeriodFilter value={period} onChange={setPeriod} />
        </div>
        <DataTable
          rows={request.data.historique}
          columns={[
        {label:"Date",value:c=>formatDate(c.date)},
        {label:"Confirmé le",value:c=>formatDate(c.confirmeLe,true)},
        {label:"Responsable",key:"responsable"},
        {label:"Observation",key:"observation"}
      ]}
          exportName="controles-stock"
        />
      </Panel>}
    </>}
    {selected&&<Operation
      key={selected.id}
      lot={selected}
      cuisine={cuisine}
      onClose={()=>setSelected(null)}
      onDone={done}
    />}
  </div>;
}
