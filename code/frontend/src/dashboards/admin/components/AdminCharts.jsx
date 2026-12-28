/* eslint-disable react-refresh/only-export-components -- Exports partagés avec les écrans du tableau de bord. */
import { useState } from "react";
import { ResponsiveContainer, CartesianGrid, XAxis, YAxis, Tooltip, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, ReferenceLine } from "recharts";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useDashboardPreferences } from "../../shared/dashboardPreferences";
import { secondaryButton } from "../styles";

export const CHART_COLORS = ["#FF6B26", "#C03221", "#F4B942", "#64748B", "#381D2A", "#22A06B", "#9467BD"];
const compact = value => Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 }).format(value);
const truncate = value => String(value ?? "").length > 22 ? String(value).slice(0, 21) + "…" : String(value ?? "");
const full = value => Number(value || 0).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
export function formatChartMoney(value) {
  return Number(value || 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " DH";
}

export function ChartPanel({ title, description, children, className = "" }) {
  const prefs = useDashboardPreferences();
  if (prefs?.showCharts === false) return null;
  return <section
    className={`min-w-0 rounded-2xl border border-platelio-border bg-white p-4 shadow-sm sm:p-5 ${className}`}
  >
    <div className="mb-4">
      <h3 className="text-base font-bold text-platelio-dark">{title}</h3>
      {description && <p className="mt-1 text-xs leading-relaxed text-platelio-muted">
      {description}
    </p>}
    </div>
    {children}
  </section>;
}

function EmptyChart() {
  return <div className="flex h-48 items-center justify-center text-sm text-platelio-muted">Aucune donnée disponible</div>;
}

function ChartTooltip({ active, payload, label, formatter = full }) {
  if (!active || !payload?.length) return null;
  return <div className="max-w-[280px] rounded-xl border border-platelio-border bg-white p-3 shadow-lg">
    {label != null && <p className="mb-2 break-words text-sm font-bold">{label}</p>}
    {payload.map((item, index) => <div key={index} className="flex flex-wrap items-center gap-2 py-1 text-xs">
      <span
        className="h-2.5 w-2.5 shrink-0 rounded-full"
        style={{ background: item.color || item.fill || item.payload?.fill }}
      />
      <span className="min-w-0 flex-1 break-words text-platelio-muted">{item.name}</span>
      <strong>
        {formatter(item.value)}
      </strong>
    </div>)}
  </div>;
}

function useChartPage(data, size) {
  const [page, setPage] = useState(1);
  const total = Math.max(1, Math.ceil(data.length / size));
  const current = Math.min(page, total);
  return {
    page: current,
    total,
    setPage,
    rows: data.slice((current-1)*size, current*size),
    start: (current-1)*size+1,
    end: Math.min(current*size, data.length),
    count: data.length
  };
}
function ChartPager({ view }) {
  if (view.total <= 1) return null;
  return <div
    className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-platelio-muted"
  >
    <span>{view.start}–{view.end} sur {view.count}</span>
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label="Graphique précédent"
        disabled={view.page === 1}
        className={secondaryButton+" !min-h-8 !px-2 !py-1"}
        onClick={() => view.setPage(view.page-1)}
      >
        <ChevronLeft size={15} />
      </button>
      <span>{view.page}/{view.total}</span>
      <button
        type="button"
        aria-label="Graphique suivant"
        disabled={view.page === view.total}
        className={secondaryButton+" !min-h-8 !px-2 !py-1"}
        onClick={() => view.setPage(view.page+1)}
      >
        <ChevronRight size={15} />
      </button>
    </div>
  </div>;
}
function SeriesLegend({ series }) {
  return <div className="mb-3 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-platelio-muted">
  {series.map((s, i) => <span key={s.key} className="flex items-center gap-1.5">
  <span
    className="h-2.5 w-2.5 rounded-sm"
    style={{background:s.color || CHART_COLORS[i % CHART_COLORS.length]}}
  />
  {s.label}
</span>)}
</div>;
}

// Même domaine numérique entre les pages : les comparaisons restent cohérentes.
function domainFor(data, keys) {
  return data.reduce(([min,max],row) => keys.reduce(([lo,hi],key) => {
    const n = Number(row[key]);
    return Number.isFinite(n) ? [Math.min(lo,n),Math.max(hi,n)] : [lo,hi];
  },[min,max]),[0,1]);
}

export function AdminAreaChart({ data = [], xKey, yKey, label = "Valeur", color = CHART_COLORS[0], height = 280, formatter }) {
  const view = useChartPage(data, 14);
  if (!data.length) return <EmptyChart/>;
  const domain = domainFor(data,[yKey]);
  return <>
    <SeriesLegend series={[{ key: yKey, label, color }]} />
    <ChartPager view={view} />
    <ResponsiveContainer width="100%" height={height} minWidth={0}>
      <AreaChart data={view.rows} margin={{ top: 12, right: 12, left: 2, bottom: 6 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
        <XAxis
          dataKey={xKey}
          tick={{fontSize:11,fill:"#64748B"}}
          minTickGap={24}
          tickFormatter={truncate}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          domain={domain}
          tickFormatter={compact}
          width={52}
          tick={{fontSize:11,fill:"#64748B"}}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<ChartTooltip formatter={formatter} />} />
        <Area
          type="linear"
          dataKey={yKey}
          name={label}
          stroke={color}
          strokeWidth={2.5}
          fill={color}
          fillOpacity={0.12}
          dot={{r:3}}
          activeDot={{r:5}}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  </>;
}

export function AdminBarChart({ data = [], xKey, series = [], height = 280, formatter }) {
  const view = useChartPage(data, 8);
  if (!data.length || !series.length) return <EmptyChart/>;
  const rowHeight = Math.max(46, 19 * series.length + 14);
  const domain = domainFor(data, series.map(s => s.key));
  return <>
    <SeriesLegend series={series} />
    <ChartPager view={view} />
    <div className="overflow-x-auto">
      <div className="min-w-[290px]">
        <ResponsiveContainer
          width="100%"
          height={Math.max(Math.min(height, 300), view.rows.length * rowHeight + 40)}
          minWidth={0}
        >
          <BarChart
            layout="vertical"
            data={view.rows}
            margin={{top:8,right:15,bottom:5,left:0}}
            barCategoryGap="23%"
            barGap={3}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />
            <XAxis
              type="number"
              domain={domain}
              tickFormatter={compact}
              tick={{fontSize:11,fill:"#64748B"}}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey={xKey}
              interval={0}
              tickFormatter={value=>String(value??"").length>18?String(value).slice(0,17)+"…":String(value??"")}
              width={135}
              tick={{fontSize:11,fill:"#475569"}}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<ChartTooltip formatter={formatter} />} cursor={{fill:"#FAF6F3"}} />
            {domain[0] < 0 && <ReferenceLine x={0} stroke="#94A3B8" />}
            {series.map((s,i) => <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label}
              fill={s.color || CHART_COLORS[i % CHART_COLORS.length]}
              radius={[
              0,
              4,
              4,
              0
            ]}
              maxBarSize={18}
              isAnimationActive={false}
            />)}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  </>;
}

export function AdminDonutChart({ data = [], nameKey = "name", valueKey = "value", height = 280, formatter = full }) {
  const valid = data.filter(item => Number(item[valueKey]) > 0).map((item,index) => ({ ...item, fill: item.color || CHART_COLORS[index % CHART_COLORS.length] })).sort((a,b) => Number(b[valueKey])-Number(a[valueKey]));
  if (!valid.length) return <EmptyChart/>;
  const total = valid.reduce((sum,item) => sum + Number(item[valueKey]),0);
  const shown = valid.length > 7 ? [...valid.slice(0,6), {
    [nameKey]: "Autres",
    [valueKey]: valid.slice(6).reduce((sum,item)=>sum+Number(item[valueKey]),0),
    fill:"#94A3B8"
  }] : valid;
  return <div className="min-w-0">
    <div className="relative">
      <ResponsiveContainer width="100%" height={Math.min(height, 235)} minWidth={0}>
        <PieChart>
          <Pie
            data={shown}
            nameKey={nameKey}
            dataKey={valueKey}
            cx="50%"
            cy="50%"
            innerRadius="52%"
            outerRadius="83%"
            paddingAngle={2}
            stroke="white"
            isAnimationActive={false}
          >
            {shown.map((item,index) => <Cell key={index} fill={item.fill} />)}
          </Pie>
          <Tooltip content={<ChartTooltip formatter={formatter} />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xs text-platelio-muted">Total</span>
        <strong className="max-w-[38%] truncate text-center text-sm" title={formatter(total)}>
          {formatter(total)}
        </strong>
      </div>
    </div>
    <ul className="max-h-56 space-y-1 overflow-y-auto text-xs">
      {shown.map((item,index) => <li key={index} className="flex items-center gap-2 rounded-lg bg-platelio-subtle/70 p-2">
        <span className="h-3 w-3 shrink-0 rounded-full" style={{background:item.fill}} />
        <span className="min-w-0 flex-1 break-words">
          {item[nameKey]}
        </span>
        <strong>
          {formatter(item[valueKey])}
        </strong>
        <span className="w-11 text-right text-platelio-muted">{(Number(item[valueKey])/total*100).toFixed(1)}%</span>
      </li>)}
    </ul>
    {valid.length > 7 && <details className="mt-3 text-xs">
      <summary className="cursor-pointer font-semibold text-platelio-primary">Détail des autres catégories</summary>
      <ul className="mt-2 max-h-56 overflow-y-auto">
        {valid.slice(6).map((item,i)=><li key={i} className="flex justify-between gap-3 border-b border-platelio-border py-2">
      <span>
        {item[nameKey]}
      </span>
      <strong>
        {formatter(item[valueKey])}
      </strong>
    </li>)}
      </ul>
    </details>}
  </div>;
}
