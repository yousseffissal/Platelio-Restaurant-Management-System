
import {
  ChartPanel,
  AdminAreaChart,
  AdminBarChart,
  AdminDonutChart,
  formatChartMoney,
} from "../dashboards/admin/components/AdminCharts";

function number(value) {
  return Number(value || 0);
}

function shortDate(value) {
  if (!value) return "";

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

export function RevenueHistoryCharts({ days = [] }) {
  const chartData = [...days]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((day) => ({
      date: shortDate(day.date),
      total: number(day.total),
      commandes: number(day.nombre),
      surPlace: number(day.surPlace),
      aEmporter: number(day.aEmporter),
      livraison: number(day.livraison),
    }));

  return (
    <div className="space-y-5">
      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <ChartPanel
          title="Évolution des recettes"
          description="Montants réellement encaissés par journée"
        >
          <AdminAreaChart
            data={chartData}
            xKey="date"
            yKey="total"
            label="Recettes"
            formatter={formatChartMoney}
            color="#FF6B26"
          />
        </ChartPanel>

        <ChartPanel
          title="Commandes encaissées"
          description="Nombre de commandes clôturées par journée"
        >
          <AdminBarChart
            data={chartData}
            xKey="date"
            series={[
              {
                key: "commandes",
                label: "Commandes",
                color: "#FF6B26",
              },
            ]}
          />
        </ChartPanel>
      </div>

      <ChartPanel
        title="Recettes par mode de consommation"
        description="Comparaison des recettes pour chaque journée affichée"
      >
        <AdminBarChart
          data={chartData}
          xKey="date"
          height={320}
          formatter={formatChartMoney}
          series={[
            {
              key: "surPlace",
              label: "Sur place",
              color: "#FF6B26",
            },
            {
              key: "aEmporter",
              label: "À emporter",
              color: "#F4B942",
            },
            {
              key: "livraison",
              label: "Livraison",
              color: "#C03221",
            },
          ]}
        />
      </ChartPanel>
    </div>
  );
}

export function RevenueDayCharts({ jour }) {
  if (!jour) return null;

  const total = number(jour.total);
  const count = number(jour.nombre);

  const average = count > 0 ? total / count : 0;

  const modes = [
    {
      name: "Sur place",
      value: number(jour.surPlace),
      color: "#FF6B26",
    },
    {
      name: "À emporter",
      value: number(jour.aEmporter),
      color: "#F4B942",
    },
    {
      name: "Livraison",
      value: number(jour.livraison),
      color: "#C03221",
    },
  ];

  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-2">
      <ChartPanel
        title="Répartition des recettes"
        description="Recettes de la journée par mode de consommation"
      >
        <AdminDonutChart
          data={modes}
          formatter={formatChartMoney}
        />
      </ChartPanel>

      <ChartPanel
        title="Analyse de la journée"
        description="Contribution de chaque mode aux recettes"
      >
        <div className="space-y-5">
          <div className="rounded-xl bg-platelio-accent-soft p-4">
            <p className="text-sm text-platelio-muted">
              Panier moyen encaissé
            </p>

            <p className="mt-2 text-3xl font-extrabold text-platelio-primary">
              {formatChartMoney(average)}
            </p>

            <p className="mt-1 text-xs text-platelio-muted">
              Recettes totales / commandes encaissées
            </p>
          </div>

          {modes.map((mode) => {
            const percentage =
              total > 0
                ? (mode.value / total) * 100
                : 0;

            return (
              <div key={mode.name}>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">
                    {mode.name}
                  </span>

                  <span className="text-sm font-bold">
                    {percentage.toFixed(1)} %
                  </span>
                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(0, percentage))}%`,
                      backgroundColor: mode.color,
                    }}
                  />
                </div>

                <p className="mt-1 text-xs text-platelio-muted">
                  {formatChartMoney(mode.value)}
                </p>
              </div>
            );
          })}
        </div>
      </ChartPanel>
    </div>
  );
}
