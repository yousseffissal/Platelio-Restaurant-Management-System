import { useCallback, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeading, Panel, Loading, ErrorNotice, SuccessNotice, Modal, Field } from "../components/AdminUI";
import { AdminBarChart, AdminAreaChart, ChartPanel, formatChartMoney } from "../components/AdminCharts";
import { panelStyle, secondaryButton, primaryButton, inputStyle } from "../styles";
import useRequest from "../hooks/useRequest";
import { errorMessage } from "../utils";
import { DataTable } from "../../shared/DataExplorer";
import PeriodFilter from "../../shared/PeriodFilter";
import { getBilan, valoriserLot } from "../../shared/stockApi";
import { money, quantity, currentMonth } from "../../shared/stockFormat";
import { ADMIN_ROUTES as A } from "../../../routers/routePaths";

function PriceDialog({lot,onClose,onDone}){
  const [prix,setPrix]=useState(""),[justificatif,setJustificatif]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
  async function submit(e){
    e.preventDefault();if(busy)return;setBusy(true);setError("");
    try{
      await valoriserLot(lot.lotId,{prixUnitaire:prix,justificatif:justificatif.trim()});
      onDone();
    }
    catch(err){
      setError(errorMessage(err));
      setBusy(false);
    }
  }
  return <Modal title="Renseigner le prix d’achat" busy={busy} onClose={onClose}>
    <form className="space-y-4 p-5" onSubmit={submit}>
      <ErrorNotice message={error} />
      <p className="font-bold">{lot.ingredient} · {lot.numeroLot}</p>
      <Field label={`Prix d’achat par ${lot.unite} (DH)`}>
        <input
          type="number"
          min="0.000001"
          max="99999999.99"
          step="0.000001"
          className={inputStyle}
          required
          value={prix}
          onChange={e=>setPrix(e.target.value)}
        />
      </Field>
      <Field label="Justificatif (facture, bon de livraison…)">
        <textarea
          className={inputStyle}
          required
          maxLength={255}
          rows={3}
          value={justificatif}
          onChange={e=>setJustificatif(e.target.value)}
        />
      </Field>
      <p className="text-xs text-platelio-muted">Utilisez le prix d’achat réel par unité de stock. Les sorties passées sans prix de ce lot seront valorisées ; les prix déjà connus ne seront pas modifiés.</p>
      <div className="flex justify-end gap-2">
        <button type="button" className={secondaryButton} onClick={onClose} disabled={busy}>Annuler</button>
        <button
          type="submit"
          className={primaryButton}
          disabled={busy||!justificatif.trim()||Number(prix)<=0}
        >Confirmer</button>
      </div>
    </form>
  </Modal>;
}
export default function Rentability(){
  const [period,setPeriod]=useState(currentMonth);
  const [lot,setLot]=useState(null),[success,setSuccess]=useState("");
  const load=useCallback(signal=>getBilan(period,signal),[period]);
  const req=useRequest(load), b=req.data;
  const columns=[
    {label:"Mois",key:"mois"},
    ...[
      ["Recettes encaissées (DH)","recettes"],
      ["Matières consommées (DH)","consommation"],
      ["Pertes valorisées (DH)","pertes"],
      ["Charges (DH)","charges"],
      ["Résultat après coûts connus (DH)","resultatConnu"]
    ].map(([label,key])=>({
      label,
      key,
      render:r=>money(r[key])
    })),
    {label:"Sorties non valorisées",key:"mouvementsNonValorises"},
    {
      label:"Résultat de gestion (DH)",
      value:r=>r.resultat??"",
      render:r=><strong
      className={r.resultat==null?"text-amber-800":Number(r.resultat)<0?"text-red-700":"text-emerald-700"}
    >
      {r.resultat==null?"Incomplet":money(r.resultat)}
    </strong>
    }
  ];
  return <div className="min-w-0 space-y-5">
    <PageHeading
      title="Rentabilité"
      description="Recettes encaissées moins coûts des matières consommées, pertes et charges enregistrées."
    >
      <button type="button" className={secondaryButton} onClick={req.refresh}><RefreshCw size={17} /> Actualiser</button>
    </PageHeading>
    <Panel><div className="p-4"><PeriodFilter value={period} onChange={setPeriod} /></div></Panel>
    <ErrorNotice message={req.error} retry={req.refresh} />
    <SuccessNotice message={success} onDismiss={()=>setSuccess("")} />
    {req.loading?<Loading/>:b&&<>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[
          ["Recettes encaissées",b.recettes,"text-emerald-700"],
          [
            "Coût des matières consommées",
            b.consommation,
            "text-platelio-dark"
          ],
          [
            "Pertes de stock valorisées",
            b.pertes,
            "text-red-700"
          ],
          [
            "Charges d’exploitation",
            b.charges,
            "text-platelio-dark"
          ],
          [
            "Résultat après coûts connus",
            b.resultatConnu,
            Number(b.resultatConnu)<0?"text-red-700":"text-emerald-700"
          ],
          [
            "Résultat de gestion",
            b.resultat,
            b.resultat==null?"text-amber-800":Number(b.resultat)<0?"text-red-700":"text-emerald-700"
          ]
        ].map(([label,value,tone])=><div className={panelStyle+" p-5"} key={label}>
          <p className="text-xs font-semibold text-platelio-muted">
            {label}
          </p>
          <strong className={"mt-2 block text-2xl "+tone}>
            {value==null?"Incomplet":money(value)}
          </strong>
        </div>)}
      </div>
      {b.mouvementsNonValorises>0&&<p
        role="status"
        className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
      >{b.mouvementsNonValorises} sortie(s) sans prix d'achat connu. Le résultat après coûts connus est partiel : aucun bénéfice complet ne peut être calculé.</p>}
      <div className="flex flex-wrap gap-2">
        <Link to={A.CAISSE} className={secondaryButton}>Voir les encaissements</Link>
        <Link to={A.STOCK_LOSSES} className={secondaryButton}>Voir les pertes</Link>
        <Link to={A.CHARGES} className={secondaryButton}>Voir les charges</Link>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartPanel title="Recettes et coûts par mois">
          <AdminBarChart
            data={b.mois}
            xKey="mois"
            series={[
          {
            key:"recettes",
            label:"Recettes",
            color:"#22A06B"
          },
          {key:"consommation",label:"Matières"},
          {
            key:"pertes",
            label:"Pertes",
            color:"#C03221"
          },
          {
            key:"charges",
            label:"Charges",
            color:"#64748B"
          }
        ]}
            formatter={formatChartMoney}
          />
        </ChartPanel>
        <ChartPanel
          title="Résultat après coûts connus"
          description={b.mouvementsNonValorises>0?"Certains coûts restent non valorisés.":undefined}
        >
          <AdminAreaChart
            data={b.mois}
            xKey="mois"
            yKey="resultatConnu"
            label="Résultat après coûts connus"
            color="#22A06B"
            formatter={formatChartMoney}
          />
        </ChartPanel>
      </div>
      {b.prixManquants?.length>0&&<Panel title="Lots à valoriser">
        <DataTable
          rows={b.prixManquants.map(r=>({...r,id:r.lotId??"sans-lot-"+r.ingredientId}))}
          columns={[
          {label:"Ingrédient",key:"ingredient"},
          {label:"Lot",value:r=>r.numeroLot??"Non identifié"},
          {label:"Sorties sans coût",key:"mouvements"},
          {label:"Quantité",value:r=>quantity(r.quantite,r.unite)}
        ]}
          exportName="valorisations-manquantes"
          actions={r=>r.lotId!=null?<button type="button" className={secondaryButton} onClick={()=>setLot(r)}>Renseigner le prix</button>:<span className="text-xs text-platelio-muted">Lot historique non identifié</span>}
        />
      </Panel>}
      <Panel title="Bilan mensuel">
        <DataTable
          columns={columns}
          rows={b.mois}
          exportName="rentabilite-mensuelle"
          placeholder="Mois, recettes, coûts…"
        />
      </Panel>
      <div
        className="rounded-xl border border-platelio-border bg-white p-4 text-xs leading-relaxed text-platelio-muted"
      >
        <strong>Base de calcul :</strong> recettes par date d’encaissement, sorties de matières et pertes par date de mouvement, charges non annulées par date de charge. Les achats encore en stock ne sont pas déduits. Ce bilan de gestion n’est pas un résultat comptable net : les décalages de dates, charges non saisies, impôts et amortissements peuvent modifier le résultat.
      </div>
    </>}
    {lot&&<PriceDialog
      lot={lot}
      onClose={()=>setLot(null)}
      onDone={()=>{
      setLot(null);
      setSuccess("Prix d’achat documenté et mouvements valorisés.");
      req.refresh();
    }}
    />}
  </div>;
}
