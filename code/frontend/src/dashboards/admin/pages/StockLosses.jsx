import { useCallback, useState } from "react";
import { RefreshCw } from "lucide-react";
import { PageHeading, Panel, Loading, ErrorNotice, Field } from "../components/AdminUI";
import { AdminBarChart, ChartPanel, formatChartMoney } from "../components/AdminCharts";
import { panelStyle, secondaryButton, inputStyle } from "../styles";
import useRequest from "../hooks/useRequest";
import { formatDate } from "../utils";
import { DataTable } from "../../shared/DataExplorer";
import PeriodFilter from "../../shared/PeriodFilter";
import { getPertes } from "../../shared/stockApi";
import { lossLabels, money, unitMoney, quantity, currentMonth } from "../../shared/stockFormat";

export default function StockLosses(){
  const [period,setPeriod]=useState(currentMonth);
  const [type,setType]=useState("");
  const load=useCallback(signal=>getPertes(period,signal),[period]);
  const req=useRequest(load);
  const all=req.data??[], rows=all.filter(x=>!type||x.categorie===type);
  const total=rows.reduce((s,x)=>s+Number(x.montant??0),0), unknown=rows.filter(x=>x.montant==null).length;
  const expired=rows.filter(x=>x.categorie==="PEREMPTION").reduce((s,x)=>s+Number(x.montant??0),0);
  const byType=Object.entries(lossLabels).map(([key,name])=>({name,value:rows.filter(r=>r.categorie===key).reduce((s,r)=>s+Number(r.montant??0),0)})).filter(x=>x.value>0);
  const byIngredient=[...new Set(rows.map(x=>x.ingredient))].map(name=>({name,value:rows.filter(r=>r.ingredient===name).reduce((s,r)=>s+Number(r.montant??0),0)})).sort((a,b)=>b.value-a.value);
  const columns=[
    {label:"Date de sortie",value:r=>formatDate(r.date,true)},{label:"Ingrédient",key:"ingredient"},{label:"Lot",key:"numeroLot"},
    {label:"Cause",value:r=>lossLabels[r.categorie]??r.categorie},{label:"Quantité perdue",value:r=>quantity(r.quantite,r.unite)},
    {label:"Prix d’achat / unité",value:r=>r.prixUnitaire??"",render:r=>unitMoney(r.prixUnitaire)},
    {
      label:"Perte (DH)",
      value:r=>r.montant??"",
      render:r=><strong className="text-red-700">
      {money(r.montant)}
    </strong>
    },
    {label:"Motif",key:"motif"},{label:"Enregistré par",key:"responsable"}
  ];
  return <div className="min-w-0 space-y-5">
    <PageHeading
      title="Pertes de stock"
      description="Valeur d’achat des matières retirées, enregistrée à la date du mouvement de stock."
    >
      <button className={secondaryButton} onClick={req.refresh}><RefreshCw size={17} /> Actualiser</button>
    </PageHeading>
    <Panel>
      <div className="flex flex-wrap items-end gap-4 p-4">
        <PeriodFilter value={period} onChange={setPeriod} />
        <Field label="Type de perte">
          <select className={inputStyle} value={type} onChange={e=>setType(e.target.value)}>
            <option value="">Tous</option>
            {Object.entries(lossLabels).map(([key,label])=><option key={key} value={key}>
      {label}
    </option>)}
          </select>
        </Field>
      </div>
    </Panel>
    <ErrorNotice message={req.error} retry={req.refresh} />
    {req.loading?<Loading/>:req.data&&<>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
        ["Sorties pour perte",rows.length],
        ["Pertes valorisées",money(total)],
        ["Dont péremption",money(expired)],
        ["Sans prix d’achat",unknown]
      ].map(([label,val])=><div className={panelStyle+" p-4"} key={label}>
        <p className="text-xs font-semibold text-platelio-muted">
          {label}
        </p>
        <strong className="mt-2 block text-xl">
          {val}
        </strong>
      </div>)}
      </div>
      {unknown>0&&<p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{unknown} mouvement(s) sans prix d’achat connu. Les montants affichés correspondent uniquement aux pertes valorisées.</p>}
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartPanel title="Pertes valorisées par cause">
          <AdminBarChart
            data={byType}
            xKey="name"
            series={[{
        key:"value",
        label:"Montant",
        color:"#C03221"
      }]}
            formatter={formatChartMoney}
          />
        </ChartPanel>
        <ChartPanel title="Pertes valorisées par ingrédient">
          <AdminBarChart
            data={byIngredient}
            xKey="name"
            series={[{
        key:"value",
        label:"Montant",
        color:"#C03221"
      }]}
            formatter={formatChartMoney}
          />
        </ChartPanel>
      </div>
      <Panel title="Journal des pertes">
        <DataTable
          rows={rows}
          columns={columns}
          exportName="pertes-stock"
          placeholder="Ingrédient, lot, cause, responsable…"
        />
      </Panel>
    </>}
  </div>;
}
