
import useRequest from "../hooks/useRequest";
import DataExplorer from "../../shared/DataExplorer";
import { useDashboardPreferences } from "../../shared/dashboardPreferences";
import { useCallback, useState } from "react";

import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";

import {
  getIncidents,
  resolveIncident,
} from "../../cuisinier/api/cuisineApi";

import {
  PageHeading,
  Panel,
  ErrorNotice,
  Loading,
  Empty,
} from "../components/AdminUI";

import {
  ChartPanel,
  AdminDonutChart,
  AdminBarChart,
} from "../components/AdminCharts";

import {
  primaryButton,
  secondaryButton,
  panelStyle,
  inputStyle,
} from "../styles";

function typeLabel(type) {
  return String(type || "AUTRE")
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/^./, (letter) => letter.toUpperCase());
}

function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className={`${panelStyle} flex items-center gap-4 p-5`}>
      <div className={`rounded-xl p-3 ${color}`}>
        <Icon size={24} />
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

export default function IncidentsAdmin() {
  const showCharts = useDashboardPreferences()?.showCharts !== false;
  const [mutationError, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const fetcher = useCallback(signal => getIncidents({}, signal), []);
  const { data: rows, loading, error: requestError, refresh: load } = useRequest(fetcher);
  const error = mutationError || requestError;

  async function resolve(incident) {
    setBusy(true);
    setError("");

    try {
      await resolveIncident(
        incident.id,
        !incident.resolu,
      );

      load();
    } catch (e) {
      setError(e.response?.data?.message ?? e.message);
    } finally {
      setBusy(false);
    }
  }

  const incidents = rows ?? [];

  const resolved = incidents.filter(
    (i) => i.resolu,
  ).length;

  const opened = incidents.length - resolved;

  const resolutionRate = incidents.length
    ? Math.round((resolved / incidents.length) * 100)
    : 0;

  const statusChart = [
    {
      name: "Ouverts",
      value: opened,
      color: "#C03221",
    },
    {
      name: "Résolus",
      value: resolved,
      color: "#22A06B",
    },
  ];

  const typeCounts = incidents.reduce((acc, i) => {
    const type = i.type || "AUTRE";

    if (!acc[type]) {
      acc[type] = {
        name: typeLabel(type),
        ouverts: 0,
        resolus: 0,
      };
    }

    if (i.resolu) {
      acc[type].resolus += 1;
    } else {
      acc[type].ouverts += 1;
    }

    return acc;
  }, {});

  const typeChart = Object.values(typeCounts);

  const types = [
    ...new Set(
      incidents.map((i) => i.type).filter(Boolean),
    ),
  ];

  const filtered = incidents.filter((i) => {
    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "OPEN" && !i.resolu) ||
      (statusFilter === "RESOLVED" && i.resolu);

    const matchesType =
      typeFilter === "ALL" ||
      i.type === typeFilter;

    return matchesStatus && matchesType;
  });

  return (
    <div className="space-y-6">
      <PageHeading
        title="Incidents cuisine"
        description="Analyse, suivi et résolution des incidents"
      >
        <button
          type="button"
          className={secondaryButton}
          onClick={load}
          disabled={loading || busy}
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
          Actualiser
        </button>
      </PageHeading>
      <ErrorNotice message={error} retry={load} />
      {loading && !rows && <Loading />}
      {rows && (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard
              label="Total incidents"
              value={incidents.length}
              icon={ShieldAlert}
              color="bg-orange-50 text-orange-600"
            />
            <StatCard
              label="Incidents ouverts"
              value={opened}
              icon={AlertTriangle}
              color="bg-red-50 text-red-600"
            />
            <StatCard
              label="Incidents résolus"
              value={resolved}
              icon={CheckCircle2}
              color="bg-emerald-50 text-emerald-600"
            />
            <StatCard
              label="Taux de résolution"
              value={
                incidents.length
                  ? `${resolutionRate}%`
                  : "—"
              }
              icon={Clock3}
              color="bg-blue-50 text-blue-600"
            />
          </div>
          {showCharts && <>
            <div className="grid gap-5 xl:grid-cols-2">
              <ChartPanel
                title="État des incidents"
                description="Incidents ouverts et résolus"
              >
                <AdminDonutChart data={statusChart} />
              </ChartPanel>
              <ChartPanel
                title="Incidents par type"
                description="Identification des problèmes les plus fréquents"
              >
                <AdminBarChart
                  data={typeChart}
                  xKey="name"
                  height={280}
                  series={[
                  {
                    key: "ouverts",
                    label: "Ouverts",
                    color: "#C03221",
                  },
                  {
                    key: "resolus",
                    label: "Résolus",
                    color: "#22A06B",
                  },
                ]}
                />
              </ChartPanel>
            </div>
            <div className={`${panelStyle} p-5`}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-semibold">
                Progression de la résolution
              </h3>
                <span className="font-bold text-emerald-600">
                  {incidents.length
                  ? `${resolutionRate}%`
                  : "—"}
                </span>
              </div>
              <div
                className="h-3 overflow-hidden rounded-full bg-gray-100"
                role="progressbar"
                aria-label="Taux de résolution"
                aria-valuenow={resolutionRate}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${resolutionRate}%` }}
                />
              </div>
              <p className="mt-3 text-sm text-platelio-muted">
              {resolved} incident(s) résolu(s) sur{" "}
              {incidents.length}.
            </p>
            </div>
          </>}
          <Panel title="Liste des incidents">
            <div className="flex flex-wrap gap-3 border-b p-4">
              <select
                className={`${inputStyle} !w-auto`}
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value)
                }
              >
                <option value="ALL">Tous les états</option>
                <option value="OPEN">Ouverts</option>
                <option value="RESOLVED">Résolus</option>
              </select>
              <select
                className={`${inputStyle} !w-auto`}
                value={typeFilter}
                onChange={(e) =>
                  setTypeFilter(e.target.value)
                }
              >
                <option value="ALL">Tous les types</option>
                {types.map((type) => (
                  <option key={type} value={type}>
                    {typeLabel(type)}
                  </option>
                ))}
              </select>
            </div>
            {!filtered.length ? (
              <Empty />
            ) : (
              <DataExplorer
                rows={filtered}
                key={statusFilter+typeFilter}
                placeholder="Commande, description, date, incident…"
                searchValue={i=>[
                i.commandeId,
                i.description,
                i.date,
                typeLabel(i.type),
                i.resolu?"Résolu":"Ouvert"
              ]}
                columns={[
                {label:"Date de signalement",key:"date"},
                {label:"Commande",key:"commandeId"},
                {label:"Type d’incident",value:i=>typeLabel(i.type)},
                {label:"Description",key:"description"},
                {label:"État",value:i=>i.resolu?"Résolu":"Ouvert"}
              ]}
                exportName="incidents"
              >
                {visible => <div className="divide-y">
                {visible.map((i) => (
                  <div
                    key={i.id}
                    className="flex flex-wrap items-center justify-between gap-4 p-5"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={`rounded-xl p-3 ${
                          i.resolu
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-red-50 text-red-600"
                        }`}
                      >
                        {i.resolu ? (
                          <CheckCircle2 size={22} />
                        ) : (
                          <AlertTriangle size={22} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong>
                            {typeLabel(i.type)}
                          </strong>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              i.resolu
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {i.resolu ? "Résolu" : "Ouvert"}
                          </span>
                        </div>
                        <p className="mt-1 break-words text-sm text-platelio-muted">
                          {i.description}
                        </p>
                        <p className="mt-2 text-xs text-platelio-muted">
                          Commande #{i.commandeId}
                          {" · "}
                          {i.dateSignalement ?? i.date}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={
                        i.resolu
                          ? secondaryButton
                          : primaryButton
                      }
                      disabled={busy || loading}
                      onClick={() => resolve(i)}
                    >
                      {i.resolu ? "Rouvrir" : "Résoudre"}
                    </button>
                  </div>
                ))}
              </div>}
              </DataExplorer>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
