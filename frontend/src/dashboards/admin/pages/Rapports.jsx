import { useCallback, useMemo, useState } from "react";
import {
  BarChart3,
  ChefHat,
  Clock,
  CreditCard,
  Package,
  Percent,
  RefreshCw,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { getRapport } from "../api/reportingApi";
import useRequest from "../hooks/useRequest";
import {
  Empty,
  ErrorNotice,
  Field,
  Loading,
  PageHeading,
  Panel,
} from "../components/AdminUI";
import {
  inputStyle,
  secondaryButton,
  tableCell,
  tableHead,
} from "../styles";

function toIsoDate(date) {
  return date.toISOString().slice(0, 10);
}

function defaultDates() {
  const fin = new Date();
  const debut = new Date();
  debut.setDate(fin.getDate() - 30);
  return { debut: toIsoDate(debut), fin: toIsoDate(fin) };
}

const RAPPORTS = [
  {
    key: "ventesProduits",
    label: "Ventes par produit",
    group: "Ventes",
    icon: ShoppingBag,
    hasLimite: false,
  },
  {
    key: "ventesCategories",
    label: "Ventes par catégorie",
    group: "Ventes",
    icon: BarChart3,
    hasLimite: false,
  },
  {
    key: "topProduits",
    label: "Top produits",
    group: "Ventes",
    icon: TrendingUp,
    hasLimite: true,
  },
  {
    key: "flopProduits",
    label: "Flop produits",
    group: "Ventes",
    icon: TrendingDown,
    hasLimite: true,
  },
  {
    key: "commandesModes",
    label: "Commandes par mode",
    group: "Commandes",
    icon: ShoppingBag,
    hasLimite: false,
  },
  {
    key: "paiementsModes",
    label: "Paiements par mode",
    group: "Commandes",
    icon: CreditCard,
    hasLimite: false,
  },
  {
    key: "tauxAnnulation",
    label: "Taux d'annulation",
    group: "Commandes",
    icon: XCircle,
    hasLimite: false,
  },
  {
    key: "activitePeriodes",
    label: "Activité par heure",
    group: "Opérations",
    icon: Clock,
    hasLimite: false,
  },
  {
    key: "delaiPreparation",
    label: "Délai de préparation",
    group: "Opérations",
    icon: ChefHat,
    hasLimite: false,
  },
  {
    key: "delaiLivraison",
    label: "Délai de livraison",
    group: "Opérations",
    icon: Truck,
    hasLimite: false,
  },
  {
    key: "performancesEmployes",
    label: "Performances employés",
    group: "Opérations",
    icon: Users,
    hasLimite: false,
  },
  {
    key: "consommationIngredients",
    label: "Consommation ingrédients",
    group: "Finance & Stock",
    icon: Package,
    hasLimite: true,
  },
  {
    key: "depensesApprovisionnement",
    label: "Dépenses approvisionnement",
    group: "Finance & Stock",
    icon: Wallet,
    hasLimite: false,
  },
  {
    key: "marges",
    label: "Marges",
    group: "Finance & Stock",
    icon: Percent,
    hasLimite: false,
  },
];

function CountCard({ label, value, icon: Icon, tone }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-platelio-panel bg-white p-4 sm:p-5">
      <span
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tone}`}
      >
        <Icon size={23} />
      </span>
      <div>
        <p className="text-xs font-medium text-platelio-muted">{label}</p>
        <p className="mt-1 text-2xl font-bold">{value}</p>
      </div>
    </div>
  );
}

function formatLabel(key) {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/^./, (c) => c.toUpperCase());
}

function formatValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Oui" : "Non";
  if (typeof value === "number") {
    return new Intl.NumberFormat("fr-FR", {
      maximumFractionDigits: 2,
    }).format(value);
  }
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export default function Rapports() {
  const defaults = useMemo(() => defaultDates(), []);
  const [rapportKey, setRapportKey] = useState("ventesProduits");
  const [debut, setDebut] = useState(defaults.debut);
  const [fin, setFin] = useState(defaults.fin);
  const [limite, setLimite] = useState(10);

  const activeRapport = useMemo(
    () => RAPPORTS.find((r) => r.key === rapportKey) ?? RAPPORTS[0],
    [rapportKey],
  );

  const fetcher = useCallback(
    (signal) =>
      getRapport(
        rapportKey,
        {
          debut,
          fin,
          ...(activeRapport.hasLimite ? { limite } : {}),
        },
        signal,
      ),
    [rapportKey, debut, fin, limite, activeRapport.hasLimite],
  );

  const { data, error, loading, refresh } = useRequest(fetcher);

  const rows = Array.isArray(data) ? data : null;
  const columns = useMemo(() => {
    if (!rows?.length) return [];
    return Object.keys(rows[0]);
  }, [rows]);

  const objectEntries = useMemo(() => {
    if (!data || Array.isArray(data) || typeof data !== "object") return [];
    return Object.entries(data);
  }, [data]);

  const ActiveIcon = activeRapport.icon;

  return (
    <div className="space-y-5">
      <PageHeading
        title="Rapports"
        description="Analysez les ventes, les délais, les stocks et la rentabilité sur la période choisie."
      >
        <button
          type="button"
          className={secondaryButton}
          onClick={refresh}
          disabled={loading}
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />{" "}
          Actualiser
        </button>
      </PageHeading>

      <div className="grid gap-3 sm:grid-cols-3">
        <CountCard
          label="Rapport actif"
          value={activeRapport.group}
          icon={ActiveIcon}
          tone="bg-platelio-cream text-platelio-primary"
        />
        <CountCard
          label="Période"
          value={`${debut} → ${fin}`}
          icon={Clock}
          tone="bg-emerald-50 text-emerald-700"
        />
        <CountCard
          label="Résultats"
          value={rows ? rows.length : objectEntries.length}
          icon={BarChart3}
          tone="bg-stone-100 text-stone-600"
        />
      </div>

      <Panel>
        <div className="grid items-end gap-3 border-b border-platelio-border p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[minmax(220px,1.4fr)_1fr_1fr_120px_auto]">
          <Field label="Type de rapport">
            <select
              className={inputStyle}
              value={rapportKey}
              onChange={(e) => setRapportKey(e.target.value)}
            >
              {["Ventes", "Commandes", "Opérations", "Finance & Stock"].map(
                (group) => (
                  <optgroup key={group} label={group}>
                    {RAPPORTS.filter((r) => r.group === group).map((r) => (
                      <option key={r.key} value={r.key}>
                        {r.label}
                      </option>
                    ))}
                  </optgroup>
                ),
              )}
            </select>
          </Field>

          <Field label="Date début">
            <input
              type="date"
              className={inputStyle}
              value={debut}
              max={fin}
              onChange={(e) => setDebut(e.target.value)}
            />
          </Field>

          <Field label="Date fin">
            <input
              type="date"
              className={inputStyle}
              value={fin}
              min={debut}
              onChange={(e) => setFin(e.target.value)}
            />
          </Field>

          <Field label="Limite">
            <input
              type="number"
              min={1}
              max={100}
              className={inputStyle}
              value={limite}
              disabled={!activeRapport.hasLimite}
              onChange={(e) =>
                setLimite(Math.max(1, Number(e.target.value) || 10))
              }
            />
          </Field>

          <button
            type="button"
            className={secondaryButton}
            onClick={() => {
              const d = defaultDates();
              setDebut(d.debut);
              setFin(d.fin);
              setLimite(10);
            }}
          >
            30 derniers jours
          </button>
        </div>

        {loading ? (
          <Loading />
        ) : error ? (
          <div className="p-5">
            <ErrorNotice message={error} retry={refresh} />
          </div>
        ) : rows ? (
          <>
            {!rows.length ? (
              <Empty
                icon={ActiveIcon}
                title="Aucune donnée sur cette période"
                description="Essayez d'élargir la plage de dates ou sélectionnez un autre rapport."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left">
                  <thead className="bg-platelio-subtle">
                    <tr>
                      {columns.map((col) => (
                        <th key={col} scope="col" className={tableHead}>
                          {formatLabel(col)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-platelio-border">
                    {rows.map((row, index) => (
                      <tr
                        key={row.id ?? index}
                        className="hover:bg-platelio-background/70"
                      >
                        {columns.map((col) => (
                          <td key={col} className={tableCell}>
                            {formatValue(row[col])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="border-t border-platelio-border px-5 py-4 text-sm text-platelio-muted">
              {rows.length} ligne(s) — {activeRapport.label}
            </div>
          </>
        ) : objectEntries.length ? (
          <>
            <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
              {objectEntries.map(([key, value]) => (
                <div
                  key={key}
                  className="rounded-xl border border-platelio-border bg-platelio-subtle/50 p-4"
                >
                  <p className="text-xs font-medium text-platelio-muted">
                    {formatLabel(key)}
                  </p>
                  <p className="mt-1 text-xl font-bold text-platelio-dark">
                    {formatValue(value)}
                  </p>
                </div>
              ))}
            </div>
            <div className="border-t border-platelio-border px-5 py-4 text-sm text-platelio-muted">
              {activeRapport.label}
            </div>
          </>
        ) : (
          <Empty
            icon={ActiveIcon}
            title="Aucune donnée disponible"
            description="Ce rapport n'a retourné aucune information pour la période sélectionnée."
          />
        )}
      </Panel>
    </div>
  );
}