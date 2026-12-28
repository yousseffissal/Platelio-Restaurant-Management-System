import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { ADMIN_ROUTES as A } from "../../../routers/routePaths";
import { RefreshCw, Package, AlertTriangle, PackageX, ArrowLeftRight } from "lucide-react";
import api from "../../../api/axios";
import E from "../../../tools/Endpoints";
import { PageHeading, Panel, Loading, ErrorNotice, Field } from "../components/AdminUI";
import { ChartPanel, AdminBarChart, AdminDonutChart } from "../components/AdminCharts";
import { DataTable } from "../../shared/DataExplorer";
import { useDashboardPreferences } from "../../shared/dashboardPreferences";
import { panelStyle, secondaryButton, inputStyle } from "../styles";
import useRequest from "../hooks/useRequest";
import { localDate, shiftDate, formatDate } from "../utils";

const status = i => Number(i.quantiteDisponible) <= 0 ? "Rupture" : i.sousSeuil || Number(i.quantiteDisponible) < Number(i.seuilMinimal) ? "Sous seuil" : "Disponible";
const typeLabel = value => String(value ?? "").replaceAll("_", " ").toLowerCase().replace(/^./, c => c.toUpperCase());
const quant = (n,u) => `${Number(n ?? 0).toLocaleString("fr-FR", { maximumFractionDigits: 3 })} ${u || ""}`.trim();
const titles = {
  ingredients: "Stock · Inventaire",
  lots: "Stock · Lots",
  mouvements: "Stock · Mouvements"
};

function Stat({ label, value, icon: Icon, tone }) {
  return <div className={panelStyle + " flex items-center gap-3 p-4"}>
    <span className={`rounded-xl p-3 ${tone}`}>
      <Icon size={23} />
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
function StateBadge({ value }) {
  return <span
    className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${value==="Rupture" || value==="Périmé" ? "bg-red-50 text-red-700" : value==="Sous seuil" || value==="Proche péremption" ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700"}`}
  >
    {value}
  </span>;
}

export default function Stock({ section = "ingredients" }) {
  const prefs = useDashboardPreferences();
  const [unit, setUnit] = useState("");
  const [filter, setFilter] = useState("");
  const [dateRange, setDateRange] = useState(() => ({ debut: localDate(shiftDate(new Date(), -30)), fin: localDate() }));
  const [applied, setApplied] = useState(dateRange);
  const load = useCallback(async signal => {
    const get = async (url, params) => (await api.get(url, { signal, params })).data;
    const ingredients = await get(E.STOCK.INGREDIENTS);
    const [lots, mouvements] = await Promise.all([
      section === "lots" ? get(E.STOCK.LOTS) : Promise.resolve([]),
      section !== "lots" ? get(E.STOCK.MOUVEMENTS, section === "mouvements" ? applied : undefined) : Promise.resolve([])
    ]);
    return { ingredients, lots, mouvements };
  }, [section, applied]);
  const req = useRequest(load);
  const { ingredients = [], lots = [], mouvements = [] } = req.data || {};
  const names = Object.fromEntries(ingredients.map(i => [i.id, i]));
  const ingredient = id => names[id]?.designation || `#${id}`;
  const units = [...new Set(ingredients.map(i=>i.unite).filter(Boolean))];
  const selectedUnit = units.includes(unit) ? unit : units[0] || "";
  const types = [...new Set(mouvements.map(m=>m.type))];
  const stockStates = ["Disponible", "Sous seuil", "Rupture"].map((name,i)=>({
    name,
    value:ingredients.filter(x=>status(x)===name).length,
    color:[
    "#22A06B",
    "#F4B942",
    "#C03221"
  ][i]
  }));
  const today = localDate();
  const soon = localDate(shiftDate(new Date(), 3));
  const lotState = l => Number(l.quantiteRestante)<=0 ? "Épuisé / retiré" : l.datePeremption && l.datePeremption < today ? "Périmé" : l.datePeremption && l.datePeremption <= soon ? "Proche péremption" : "Disponible";
  const rows = section === "ingredients" ? ingredients.filter(i=>!filter || status(i)===filter)
    : section === "lots" ? lots.filter(l=>!filter || lotState(l)===filter)
    : mouvements.filter(m=>!filter || m.type===filter);
  const columns = section === "ingredients" ? [
    {label:"Désignation de l’ingrédient",key:"designation"},{label:"Code",key:"code"},
    {label:"Quantité disponible",value:i=>quant(i.quantiteDisponible,i.unite)},
    {label:"Seuil minimal",value:i=>quant(i.seuilMinimal,i.unite)},
    {label:"Conservation",key:"conditionsConservation"},
    {label:"État du stock",value:status,render:i=><StateBadge value={status(i)} />}
  ] : section === "lots" ? [
    {label:"Numéro de lot",key:"numeroLot"},{label:"Ingrédient",value:l=>ingredient(l.ingredientId)},
    {label:"Quantité initiale",value:l=>quant(l.quantiteInitiale,names[l.ingredientId]?.unite)},
    {label:"Quantité restante",value:l=>quant(l.quantiteRestante,names[l.ingredientId]?.unite)},
    {label:"Date de réception",value:l=>formatDate(l.dateReception)},
    {label:"Date de péremption",value:l=>l.datePeremption ? formatDate(l.datePeremption) : "Sans date"},
    {label:"État du lot",value:lotState,render:l=><StateBadge value={lotState(l)} />}
  ] : [
    {label:"Date et heure du mouvement",value:m=>formatDate(m.dateMouvement,true)},
    {label:"Ingrédient",value:m=>ingredient(m.ingredientId)},
    {label:"Type de mouvement",value:m=>typeLabel(m.type)},
    {
      label:"Quantité signée",
      value:m=>quant(m.quantite,names[m.ingredientId]?.unite),
      render:m=><strong className={Number(m.quantite)<0?"text-red-700":"text-emerald-700"}>
      {quant(m.quantite,names[m.ingredientId]?.unite)}
    </strong>
    },
    {label:"Commande",value:m=>m.commandeId?"#"+m.commandeId:"—"},{label:"Motif",key:"motif"}
  ];
  const options = section==="ingredients" ? ["Disponible","Sous seuil","Rupture"] : section==="lots" ? [
    "Disponible",
    "Périmé",
    "Proche péremption",
    "Épuisé / retiré"
  ] : types;
  return <div className="space-y-5">
    <PageHeading title={titles[section]}>
      {section==="ingredients"&&<Link to={A.STOCK_CONTROL} className={secondaryButton}>Contrôle quotidien</Link>}
      {section==="lots"&&<Link to={A.STOCK_ALERTS} className={secondaryButton}>Alertes et péremptions</Link>}
      <button type="button" className={secondaryButton} disabled={req.loading} onClick={req.refresh}><RefreshCw size={17} /> Actualiser</button>
    </PageHeading>
    <ErrorNotice message={req.error} retry={req.refresh} />
    {req.loading ? <Loading/> : req.data && <>
      {section==="ingredients" && <>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Stat
            label="Ingrédients"
            value={ingredients.length}
            icon={Package}
            tone="bg-orange-50 text-orange-700"
          />
          <Stat
            label="Sous seuil"
            value={stockStates[1].value}
            icon={AlertTriangle}
            tone="bg-amber-50 text-amber-700"
          />
          <Stat
            label="Ruptures"
            value={stockStates[2].value}
            icon={PackageX}
            tone="bg-red-50 text-red-700"
          />
          <Stat
            label="Mouvements (30 j)"
            value={mouvements.length}
            icon={ArrowLeftRight}
            tone="bg-blue-50 text-blue-700"
          />
        </div>
        {prefs?.showCharts !== false && <>
          <div className="grid gap-4 xl:grid-cols-2">
            <ChartPanel title="État des ingrédients"><AdminDonutChart data={stockStates} /></ChartPanel>
            <ChartPanel title="Mouvements des 30 derniers jours">
              <AdminBarChart
                data={types.map(type=>({name:typeLabel(type),value:mouvements.filter(m=>m.type===type).length}))}
                xKey="name"
                series={[{key:"value",label:"Nombre de mouvements"}]}
              />
            </ChartPanel>
          </div>
          <ChartPanel title="Stock disponible et seuil minimal">
            <div className="mb-3 max-w-[210px]">
              <Field label="Unité de mesure">
                <select
                  className={inputStyle}
                  value={selectedUnit}
                  onChange={e=>setUnit(e.target.value)}
                >
                  {units.map(u=><option key={u}>
              {u}
            </option>)}
                </select>
              </Field>
            </div>
            <AdminBarChart
              data={ingredients.filter(i=>i.unite===selectedUnit).map(i=>({
              name:i.designation,
              disponible:Number(i.quantiteDisponible),
              seuil:Number(i.seuilMinimal)
            }))}
              xKey="name"
              series={[{key:"disponible",label:`Disponible (${selectedUnit})`},{
              key:"seuil",
              label:`Seuil (${selectedUnit})`,
              color:"#C03221"
            }]}
              formatter={value=>quant(value,selectedUnit)}
            />
          </ChartPanel>
        </>}
      </>}
      <Panel
        title={section==="ingredients"?"Inventaire des ingrédients":section==="lots"?"Lots en stock":"Historique des mouvements"}
      >
        <div className="flex flex-wrap items-end gap-3 border-b border-platelio-border p-4">
          <Field label={section==="mouvements"?"Type de mouvement":"État"}>
            <select className={inputStyle} value={filter} onChange={e=>setFilter(e.target.value)}>
              <option value="">Tous</option>
              {options.map(v=><option key={v} value={v}>
            {section==="mouvements"?typeLabel(v):v}
          </option>)}
            </select>
          </Field>
          {section==="mouvements" && <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={e=>{
            e.preventDefault();
            setApplied({...dateRange});
          }}
          >
            <Field label="Du">
              <input
                type="date"
                required
                max={dateRange.fin}
                className={inputStyle}
                value={dateRange.debut}
                onChange={e=>setDateRange({...dateRange,debut:e.target.value})}
              />
            </Field>
            <Field label="Au">
              <input
                type="date"
                required
                min={dateRange.debut}
                className={inputStyle}
                value={dateRange.fin}
                onChange={e=>setDateRange({...dateRange,fin:e.target.value})}
              />
            </Field>
            <button type="submit" className={secondaryButton}>Appliquer</button>
          </form>}
        </div>
        <DataTable
          key={section}
          rows={rows}
          columns={columns}
          exportName={"stock-"+section}
          placeholder={section==="ingredients"?"Ingrédient, code, quantité…":section==="lots"?"Numéro de lot, ingrédient, péremption…":"Ingrédient, type, commande, motif…"}
        />
      </Panel>
    </>}
  </div>;
}
