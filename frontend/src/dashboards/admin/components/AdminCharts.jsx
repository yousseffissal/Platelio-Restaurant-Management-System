import {
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

export const CHART_COLORS = [
  "#FF6B26",
  "#C03221",
  "#FFB997",
  "#F4B942",
  "#381D2A",
  "#22A06B",
  "#64748B",
];

export function formatChartMoney(value) {
  return `${Number(value || 0).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} DH`;
}

export function ChartPanel({
  title,
  description,
  children,
  className = "",
}) {
  return (
    <section
      className={`min-w-0 rounded-2xl border
        border-platelio-border bg-white p-5
        shadow-sm ${className}`}
    >
      <div className="mb-5">
        <h3 className="text-base font-semibold text-platelio-dark">
          {title}
        </h3>

        {description && (
          <p className="mt-1 text-sm text-platelio-muted">
            {description}
          </p>
        )}
      </div>

      {children}
    </section>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-64 items-center justify-center">
      <p className="text-sm text-platelio-muted">
        Aucune donnée disponible
      </p>
    </div>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
  formatter,
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-lg">
      {label != null && (
        <p className="mb-2 text-sm font-semibold text-gray-800">
          {label}
        </p>
      )}

      {payload.map((item, index) => (
        <div
          key={`${item.dataKey}-${index}`}
          className="flex items-center gap-2 py-1 text-xs"
        >
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: item.color || item.fill }}
          />

          <span className="text-gray-500">
            {item.name}
          </span>

          <span className="ml-auto font-semibold text-gray-800">
            {formatter
              ? formatter(item.value)
              : item.value}
          </span>
        </div>
      ))}
    </div>
  );
}

export function AdminAreaChart({
  data = [],
  xKey,
  yKey,
  label = "Valeur",
  color = CHART_COLORS[0],
  height = 280,
  formatter,
}) {
  if (!data.length) return <EmptyChart />;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart
        data={data}
        margin={{ top: 10, right: 15, left: 0, bottom: 0 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="#E5E7EB"
        />

        <XAxis
          dataKey={xKey}
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 12, fill: "#64748B" }}
        />

        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 12, fill: "#64748B" }}
          width={65}
        />

        <Tooltip
          content={<ChartTooltip formatter={formatter} />}
        />

        <Area
          type="monotone"
          dataKey={yKey}
          name={label}
          stroke={color}
          strokeWidth={3}
          fill={color}
          fillOpacity={0.12}
          activeDot={{ r: 5 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function AdminBarChart({
  data = [],
  xKey,
  series = [],
  height = 280,
  formatter,
}) {
  if (!data.length) return <EmptyChart />;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        margin={{ top: 10, right: 15, left: 0, bottom: 10 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="#E5E7EB"
        />

        <XAxis
          dataKey={xKey}
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11, fill: "#64748B" }}
        />

        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 12, fill: "#64748B" }}
        />

        <Tooltip
          content={<ChartTooltip formatter={formatter} />}
          cursor={{ fill: "#F8FAFC" }}
        />

        {series.length > 1 && <Legend />}

        {series.map((item, index) => (
          <Bar
            key={item.key}
            dataKey={item.key}
            name={item.label}
            fill={
              item.color ||
              CHART_COLORS[index % CHART_COLORS.length]
            }
            radius={[6, 6, 0, 0]}
            maxBarSize={45}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function AdminDonutChart({
  data = [],
  nameKey = "name",
  valueKey = "value",
  height = 280,
  formatter,
}) {
  const validData = data.filter(
    (item) => Number(item[valueKey]) > 0,
  );

  if (!validData.length) return <EmptyChart />;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={validData}
          nameKey={nameKey}
          dataKey={valueKey}
          cx="50%"
          cy="45%"
          innerRadius="48%"
          outerRadius="72%"
          paddingAngle={3}
          stroke="none"
        >
          {validData.map((item, index) => (
            <Cell
              key={`${item[nameKey]}-${index}`}
              fill={
                item.color ||
                CHART_COLORS[index % CHART_COLORS.length]
              }
            />
          ))}
        </Pie>

        <Tooltip
          content={<ChartTooltip formatter={formatter} />}
        />

        <Legend
          verticalAlign="bottom"
          iconType="circle"
          wrapperStyle={{ fontSize: 12 }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}