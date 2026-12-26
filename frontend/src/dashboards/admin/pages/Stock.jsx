
import { useCallback, useEffect, useState } from "react";
import {
  RefreshCw,
  Package,
  AlertTriangle,
  PackageX,
  ArrowLeftRight,
} from "lucide-react";

import api from "../../../api/axios";
import E from "../../../tools/Endpoints";

import {
  PageHeading,
  Panel,
  Loading,
  ErrorNotice,
  Empty,
} from "../components/AdminUI";

import {
  ChartPanel,
  AdminBarChart,
  AdminDonutChart,
} from "../components/AdminCharts";

import {
  panelStyle,
  secondaryButton,
  inputStyle,
} from "../styles";

function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className={`${panelStyle} flex items-center gap-4 p-5`}>
      <div className={`rounded-xl p-3 ${color}`}>
        <Icon size={23} />
      </div>

      <div>
        <p className="text-sm text-platelio-muted">
          {label}
        </p>

        <p className="mt-1 text-2xl font-bold">
          {value}
        </p>
      </div>
    </div>
  );
}

export default function Stock() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [unit, setUnit] = useState("");

  const load = useCallback(async (signal) => {
    setLoading(true);
    setError("");

    try {
      const result = await Promise.all(
        [
          E.STOCK.INGREDIENTS,
          E.STOCK.LOTS,
          E.STOCK.MOUVEMENTS,
        ].map(async (url) => {
          const response = await api.get(url, { signal });
          return response.data;
        }),
      );

      if (!signal?.aborted) {
        setData(result);
      }
    } catch (e) {
      if (!signal?.aborted) {
        setError(e.response?.data?.message ?? e.message);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    load(controller.signal);

    return () => controller.abort();
  }, [load]);

  const [
    ingredients = [],
    lots = [],
    mouvements = [],
  ] = data ?? [];

  const ruptures = ingredients.filter(
    (i) => Number(i.quantiteDisponible) <= 0,
  );

  const sousSeuil = ingredients.filter(
    (i) =>
      Number(i.quantiteDisponible) > 0 &&
      i.sousSeuil,
  );

  const disponibles = ingredients.filter(
    (i) =>
      Number(i.quantiteDisponible) > 0 &&
      !i.sousSeuil,
  );

  const stockStatus = [
    {
      name: "Disponible",
      value: disponibles.length,
      color: "#22A06B",
    },
    {
      name: "Sous seuil",
      value: sousSeuil.length,
      color: "#F4B942",
    },
    {
      name: "Rupture",
      value: ruptures.length,
      color: "#C03221",
    },
  ];

  const units = [
    ...new Set(
      ingredients.map((i) => i.unite).filter(Boolean),
    ),
  ];

  const selectedUnit = units.includes(unit)
    ? unit
    : units[0] || "";

  const stockComparison = ingredients
    .filter((i) => i.unite === selectedUnit)
    .map((i) => ({
      name: i.designation,
      disponible: Number(i.quantiteDisponible),
      seuil: Number(i.seuilMinimal),
    }));

  const movementCounts = mouvements.reduce((acc, m) => {
    const type = m.type || "AUTRE";

    acc[type] = (acc[type] || 0) + 1;

    return acc;
  }, {});

  const movementChart = Object.entries(
    movementCounts,
  ).map(([name, value]) => ({
    name,
    value,
  }));

  return (
    <div className="space-y-6">
      <PageHeading
        title="Gestion du stock"
        description="Inventaire, disponibilité et mouvements du stock"
      >
        <button
          type="button"
          className={secondaryButton}
          disabled={loading}
          onClick={() => load()}
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
          Actualiser
        </button>
      </PageHeading>

      <ErrorNotice message={error} />

      {loading && !data && <Loading />}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard
              label="Ingrédients"
              value={ingredients.length}
              icon={Package}
              color="bg-orange-50 text-orange-600"
            />

            <StatCard
              label="Sous seuil"
              value={sousSeuil.length}
              icon={AlertTriangle}
              color="bg-amber-50 text-amber-600"
            />

            <StatCard
              label="Ruptures"
              value={ruptures.length}
              icon={PackageX}
              color="bg-red-50 text-red-600"
            />

            <StatCard
              label="Mouvements"
              value={mouvements.length}
              icon={ArrowLeftRight}
              color="bg-blue-50 text-blue-600"
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <ChartPanel
              title="État global du stock"
              description="Répartition des ingrédients selon leur disponibilité"
            >
              <AdminDonutChart data={stockStatus} />
            </ChartPanel>

            <ChartPanel
              title="Mouvements du stock"
              description="Nombre de mouvements par type"
            >
              <AdminBarChart
                data={movementChart}
                xKey="name"
                series={[
                  {
                    key: "value",
                    label: "Mouvements",
                    color: "#FF6B26",
                  },
                ]}
              />
            </ChartPanel>
          </div>

          <ChartPanel
            title="Disponibilité des ingrédients"
            description="Comparaison entre le stock disponible et le seuil minimal"
          >
            <div className="mb-5 flex justify-end">
              <select
                className={`${inputStyle} !w-auto`}
                value={selectedUnit}
                onChange={(e) => setUnit(e.target.value)}
                aria-label="Unité de mesure"
              >
                {units.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <AdminBarChart
              data={stockComparison}
              xKey="name"
              height={340}
              formatter={(value) =>
                `${value} ${selectedUnit}`
              }
              series={[
                {
                  key: "disponible",
                  label: "Stock disponible",
                  color: "#FF6B26",
                },
                {
                  key: "seuil",
                  label: "Seuil minimal",
                  color: "#C03221",
                },
              ]}
            />
          </ChartPanel>

          <Panel title="Inventaire des ingrédients">
            {!ingredients.length ? (
              <Empty />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-platelio-muted">
                    <tr>
                      <th className="p-4">Ingrédient</th>
                      <th className="p-4">Disponible</th>
                      <th className="p-4">Seuil minimal</th>
                      <th className="p-4">État</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y">
                    {ingredients.map((i) => {
                      const rupture =
                        Number(i.quantiteDisponible) <= 0;

                      return (
                        <tr key={i.id}>
                          <td className="p-4 font-semibold">
                            {i.designation}
                          </td>

                          <td className="p-4">
                            {i.quantiteDisponible} {i.unite}
                          </td>

                          <td className="p-4">
                            {i.seuilMinimal} {i.unite}
                          </td>

                          <td className="p-4">
                            <span
                              className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                                rupture
                                  ? "bg-red-50 text-red-700"
                                  : i.sousSeuil
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {rupture
                                ? "Rupture"
                                : i.sousSeuil
                                  ? "Sous seuil"
                                  : "Disponible"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel title="Lots en stock">
            {!lots.length ? (
              <Empty />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="p-4">Numéro de lot</th>
                      <th className="p-4">Ingrédient</th>
                      <th className="p-4">Quantité restante</th>
                      <th className="p-4">Péremption</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y">
                    {lots.map((l) => {
                      const ingredient = ingredients.find(
                        (i) => i.id === l.ingredientId,
                      );

                      return (
                        <tr key={l.id}>
                          <td className="p-4 font-semibold">
                            {l.numeroLot}
                          </td>

                          <td className="p-4">
                            {ingredient?.designation ??
                              l.ingredientId}
                          </td>

                          <td className="p-4">
                            {l.quantiteRestante}{" "}
                            {ingredient?.unite}
                          </td>

                          <td className="p-4">
                            {l.datePeremption ?? "Sans date"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel title="Mouvements du stock — 30 derniers jours">
            {!mouvements.length ? (
              <Empty />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="p-4">Date</th>
                      <th className="p-4">Ingrédient</th>
                      <th className="p-4">Type</th>
                      <th className="p-4">Quantité</th>
                      <th className="p-4">Motif</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y">
                    {mouvements.map((m) => {
                      const ingredient = ingredients.find(
                        (i) => i.id === m.ingredientId,
                      );

                      return (
                        <tr key={m.id}>
                          <td className="whitespace-nowrap p-4">
                            {m.dateMouvement}
                          </td>

                          <td className="p-4">
                            {ingredient?.designation ??
                              m.ingredientId}
                          </td>

                          <td className="p-4">{m.type}</td>

                          <td
                            className={`p-4 font-semibold ${
                              Number(m.quantite) < 0
                                ? "text-red-600"
                                : "text-emerald-600"
                            }`}
                          >
                            {m.quantite} {ingredient?.unite}
                          </td>

                          <td className="p-4">
                            {m.motif || "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
