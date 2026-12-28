import { useDashboardPreferences } from "../../shared/dashboardPreferences";
import DataExplorer from "../../shared/DataExplorer";

import {
  useCallback,
  useMemo,
  useState,
} from "react";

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
  ChartPanel,
  AdminAreaChart,
  AdminBarChart,
  AdminDonutChart,
  formatChartMoney,
} from "../components/AdminCharts";

import {
  inputStyle,
  secondaryButton,
  tableCell,
  tableHead,
} from "../styles";

function toIsoDate(date) {
  const year = date.getFullYear();
  const month = String(
    date.getMonth() + 1,
  ).padStart(2, "0");

  const day = String(
    date.getDate(),
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function defaultDates() {
  const fin = new Date();
  const debut = new Date();

  debut.setDate(fin.getDate() - 29);

  return {
    debut: toIsoDate(debut),
    fin: toIsoDate(fin),
  };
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
    label: "Approvisionnement",
    group: "Finance & Stock",
    icon: Wallet,
    hasLimite: false,
  },
  {
    key: "marges",
    label: "Marges estimées",
    group: "Finance & Stock",
    icon: Percent,
    hasLimite: false,
  },
];

const LABELS = {
  SUR_PLACE: "Sur place",
  A_EMPORTER: "À emporter",
  LIVRAISON: "Livraison",
  ENTREE: "Entrée",
  PLAT: "Plat",
  DESSERT: "Dessert",
  BOISSON: "Boisson",
  ACCOMPAGNEMENT: "Accompagnement",
  AUTRE: "Autre",
  ESPECES: "Espèces",
  CARTE: "Carte bancaire",
};

const MONEY_FIELDS = new Set([
  "chiffreAffaires",
  "cout",
  "marge",
  "montant",
]);

const MONEY_REPORTS = new Set([
  "ventesProduits",
  "ventesCategories",
  "paiementsModes",
  "depensesApprovisionnement",
]);

function number(value) {
  const result = Number(value);

  return Number.isFinite(result)
    ? result
    : 0;
}

function formatNumber(value) {
  return number(value).toLocaleString("fr-FR", {
    maximumFractionDigits: 2,
  });
}

function reportColumnLabel(key, report) {
  const fields = {
    chiffreAffaires:"Chiffre d’affaires (DH)",
    cout:"Coût estimé (DH)",
    marge:"Marge estimée (DH)",
    tauxMarge:"Taux de marge (%)",
    montant:"Montant (DH)",
    nombreCommandes:"Nombre de commandes",
    commandes:"Nombre de commandes",
    produit:"Produit",
    quantite:"Quantité",
    employe:"Employé",
    employeId:"Identifiant employé",
    libelle:"Libellé",
    valeur:"Valeur",
    dureeMoyenne:"Durée moyenne",
    nombre:"Nombre"
  };
  if (key==="libelle") return ({
    ventesProduits:"Produit",
    ventesCategories:"Catégorie",
    topProduits:"Produit",
    flopProduits:"Produit",
    consommationIngredients:"Ingrédient",
    commandesModes:"Mode de consommation",
    paiementsModes:"Mode de paiement",
    activitePeriodes:"Heure de création",
    depensesApprovisionnement:"Fournisseur"
  })[report] || "Indicateur";
  if (key==="valeur") return MONEY_REPORTS.has(report) ? "Montant (DH)" : ({
    topProduits:"Quantité commandée",
    flopProduits:"Quantité commandée",
    consommationIngredients:"Quantité consommée",
    delaiPreparation:"Durée moyenne (min)",
    delaiLivraison:"Durée moyenne (min)",
    commandesModes:"Nombre de commandes",
    activitePeriodes:"Nombre de commandes"
  })[report] || "Valeur";
  return fields[key] || formatLabel(key);
}

function formatLabel(key) {
  return LABELS[key] || String(key)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replaceAll("_", " ")
    .replace(/^./, (c) => c.toUpperCase());
}

function formatValue(value, key, reportKey) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "—";
  }

  if (typeof value === "boolean") {
    return value ? "Oui" : "Non";
  }

  if (typeof value === "number") {
    if (
      MONEY_FIELDS.has(key) ||
      (
        key === "valeur" &&
        MONEY_REPORTS.has(reportKey)
      )
    ) {
      return formatChartMoney(value);
    }

    if (
      key === "tauxMarge" ||
      key === "taux" ||
      key === "tauxAnnulation"
    ) {
      return `${formatNumber(value)} %`;
    }

    if (
      key === "valeur" &&
      (
        reportKey === "delaiPreparation" ||
        reportKey === "delaiLivraison"
      )
    ) {
      return `${formatNumber(value)} min`;
    }

    return formatNumber(value);
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return LABELS[value] || String(value);
}

function CountCard({
  label,
  value,
  icon: Icon,
  tone,
}) {
  return (
    <div
      className="flex min-w-0 items-center gap-4 rounded-2xl border border-platelio-panel bg-white p-4 sm:p-5"
    >
      <span
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tone}`}
      >
        <Icon size={23} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-platelio-muted">
          {label}
        </p>
        <p className="mt-1 break-words text-lg font-bold sm:text-xl">
          {value}
        </p>
      </div>
    </div>
  );
}

function ReportNotice({ children }) {
  return (
    <div
      className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-800"
    >
      {children}
    </div>
  );
}

function ReportCharts({ reportKey, data }) {
  const prefs = useDashboardPreferences();
  if (prefs?.showCharts === false || !data) return null;

  const rows = Array.isArray(data)
    ? data
    : [];

  const points = rows.map((row) => ({
    name: LABELS[row.libelle] ||
      row.libelle ||
      "—",

    value: number(row.valeur),
  }));

  switch (reportKey) {
    case "ventesProduits":
      return (
        <ChartPanel
          title="Ventes par produit"
          description="Valeur des lignes de commandes non annulées."
        >
          <AdminBarChart
            data={points}
            xKey="name"
            height={340}
            formatter={formatChartMoney}
            series={[
              {
                key: "value",
                label: "Ventes",
                color: "#FF6B26",
              },
            ]}
          />
        </ChartPanel>
      );

    case "ventesCategories":
      return (
        <div className="grid gap-5 xl:grid-cols-2">
          <ChartPanel
            title="Répartition des ventes"
            description="Contribution de chaque catégorie"
          >
            <AdminDonutChart
              data={points}
              formatter={formatChartMoney}
            />
          </ChartPanel>
          <ChartPanel
            title="Comparaison des catégories"
            description="Valeur des commandes non annulées"
          >
            <AdminBarChart
              data={points}
              xKey="name"
              formatter={formatChartMoney}
              series={[
                {
                  key: "value",
                  label: "Ventes",
                  color: "#FF6B26",
                },
              ]}
            />
          </ChartPanel>
        </div>
      );

    case "topProduits":
    case "flopProduits": {
      const top = reportKey === "topProduits";

      return (
        <ChartPanel
          title={
            top
              ? "Produits les plus commandés"
              : "Produits les moins commandés"
          }
          description="Quantités commandées hors commandes annulées."
        >
          <AdminBarChart
            data={points}
            xKey="name"
            height={340}
            series={[
              {
                key: "value",
                label: "Quantité",
                color: top
                  ? "#22A06B"
                  : "#C03221",
              },
            ]}
          />
        </ChartPanel>
      );
    }

    case "commandesModes":
      return (
        <div className="grid gap-5 xl:grid-cols-2">
          <ChartPanel
            title="Modes de consommation"
            description="Répartition des commandes non annulées"
          >
            <AdminDonutChart data={points} />
          </ChartPanel>
          <ChartPanel
            title="Volume des commandes"
            description="Comparaison des modes de consommation"
          >
            <AdminBarChart
              data={points}
              xKey="name"
              series={[
                {
                  key: "value",
                  label: "Commandes",
                  color: "#FF6B26",
                },
              ]}
            />
          </ChartPanel>
        </div>
      );

    case "paiementsModes":
      return (
        <div className="space-y-4">
          <ReportNotice>
            Paiements enregistrés. Les recettes encaissées sont consultables dans Caisse et recettes.
          </ReportNotice>
          <ChartPanel
            title="Répartition des paiements"
            description="Montants enregistrés par mode de paiement"
          >
            <AdminDonutChart
              data={points}
              formatter={formatChartMoney}
            />
          </ChartPanel>
        </div>
      );

    case "tauxAnnulation": {
      if (Array.isArray(data)) return null;

      const total = Number(
        data.total ??
        data.totalCommandes,
      );

      const cancelled = Number(
        data.annulees ??
        data.commandesAnnulees ??
        data.nombreAnnulees,
      );

      if (
        !Number.isFinite(total) ||
        !Number.isFinite(cancelled) ||
        total < 0 ||
        cancelled < 0 ||
        cancelled > total
      ) {
        return null;
      }

      const rate = total > 0
        ? cancelled / total * 100
        : 0;

      return (
        <div className="grid gap-5 xl:grid-cols-2">
          <ChartPanel
            title="Commandes annulées"
            description="Comparaison des commandes annulées et non annulées"
          >
            <AdminDonutChart
              data={[
                {
                  name: "Non annulées",
                  value: total - cancelled,
                  color: "#22A06B",
                },
                {
                  name: "Annulées",
                  value: cancelled,
                  color: "#C03221",
                },
              ]}
            />
          </ChartPanel>
          <ChartPanel
            title="Taux d'annulation"
            description="Indicateur sur la période sélectionnée"
          >
            <div className="space-y-5 py-6">
              <p className="text-5xl font-extrabold text-platelio-primary">
                {total > 0
                  ? `${rate.toFixed(1)} %`
                  : "—"}
              </p>
              <div className="h-4 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-red-500 transition-all duration-500"
                  style={{
                    width: `${rate}%`,
                  }}
                />
              </div>
              <p className="text-sm text-platelio-muted">
                {cancelled} commande(s)
                annulée(s) sur {total}.
              </p>
            </div>
          </ChartPanel>
        </div>
      );
    }

    case "activitePeriodes": {
      const hours = Array.from(
        { length: 24 },
        (_, hour) => {
          const name =
            `${String(hour).padStart(2, "0")}h`;

          const point = points.find(
            (item) => item.name === name,
          );

          return {
            name,
            value: point?.value ?? 0,
          };
        },
      );

      return (
        <ChartPanel
          title="Activité du restaurant"
          description="Nombre de commandes selon leur heure de création"
        >
          <AdminAreaChart
            data={hours}
            xKey="name"
            yKey="value"
            label="Commandes"
            height={320}
            color="#FF6B26"
          />
        </ChartPanel>
      );
    }

    case "delaiPreparation":
    case "delaiLivraison":
      return (
        <ChartPanel
          title={
            reportKey === "delaiPreparation"
              ? "Délais moyens de préparation"
              : "Délai moyen de livraison"
          }
          description="Durées calculées à partir des opérations enregistrées"
        >
          <AdminBarChart
            data={points}
            xKey="name"
            formatter={(value) =>
              `${formatNumber(value)} min`
            }
            series={[
              {
                key: "value",
                label: "Délai moyen",
                color: "#FF6B26",
              },
            ]}
          />
        </ChartPanel>
      );

    case "performancesEmployes": {
      const employees = rows.map((row) => ({
        name: row.employe,
        commandes: number(row.commandes),
        montant: number(row.montant),
      }));

      return (
        <div className="space-y-5">
          <ChartPanel
            title="Commandes par employé"
            description="Commandes non annulées associées à chaque employé"
          >
            <AdminBarChart
              data={employees}
              xKey="name"
              height={320}
              series={[
                {
                  key: "commandes",
                  label: "Commandes",
                  color: "#FF6B26",
                },
              ]}
            />
          </ChartPanel>
          <ChartPanel
            title="Montant des commandes"
            description="Valeur des commandes associées aux employés, hors annulations"
          >
            <AdminBarChart
              data={employees}
              xKey="name"
              height={320}
              formatter={formatChartMoney}
              series={[
                {
                  key: "montant",
                  label: "Montant",
                  color: "#22A06B",
                },
              ]}
            />
          </ChartPanel>
        </div>
      );
    }

    case "consommationIngredients":
      return (
        <ReportNotice>
          Consommation par ingrédient : les unités de mesure diffèrent.
        </ReportNotice>
      );

    case "depensesApprovisionnement":
      return (
        <ChartPanel
          title="Approvisionnement par fournisseur"
          description="Valeur des commandes fournisseurs (hors paiements)"
        >
          <AdminBarChart
            data={points}
            xKey="name"
            height={340}
            formatter={formatChartMoney}
            series={[
              {
                key: "value",
                label: "Montant des commandes",
                color: "#FF6B26",
              },
            ]}
          />
        </ChartPanel>
      );

    case "marges": {
      const margins = rows.map((row) => ({
        name: row.produit,
        chiffreAffaires: number(
          row.chiffreAffaires,
        ),
        cout: number(row.cout),
        marge: number(row.marge),
        tauxMarge: number(row.tauxMarge),
      }));

      return (
        <div className="space-y-5">
          <ReportNotice>
            Marges estimées hors charges d’exploitation.
          </ReportNotice>
          <ChartPanel
            title="Ventes, coûts et marges"
            description="Comparaison économique par produit"
          >
            <AdminBarChart
              data={margins}
              xKey="name"
              height={360}
              formatter={formatChartMoney}
              series={[
                {
                  key: "chiffreAffaires",
                  label: "Ventes",
                  color: "#FF6B26",
                },
                {
                  key: "cout",
                  label: "Coût estimé",
                  color: "#C03221",
                },
                {
                  key: "marge",
                  label: "Marge estimée",
                  color: "#22A06B",
                },
              ]}
            />
          </ChartPanel>
          <ChartPanel
            title="Taux de marge"
            description="Marge estimée rapportée à la valeur des ventes"
          >
            <AdminBarChart
              data={margins}
              xKey="name"
              height={320}
              formatter={(value) =>
                `${formatNumber(value)} %`
              }
              series={[
                {
                  key: "tauxMarge",
                  label: "Taux de marge",
                  color: "#22A06B",
                },
              ]}
            />
          </ChartPanel>
        </div>
      );
    }

    default:
      return null;
  }
}

export default function Rapports() {
  const defaults = useMemo(
    () => defaultDates(),
    [],
  );

  const [rapportKey, setRapportKey] =
    useState("ventesProduits");

  const [debut, setDebut] =
    useState(defaults.debut);

  const [fin, setFin] =
    useState(defaults.fin);

  const [limite, setLimite] =
    useState(10);

  const [showTable, setShowTable] =
    useState(true);

  const activeRapport = useMemo(
    () =>
      RAPPORTS.find(
        (r) => r.key === rapportKey,
      ) ?? RAPPORTS[0],
    [rapportKey],
  );

  const fetcher = useCallback(
    (signal) =>
      getRapport(
        rapportKey,
        {
          debut,
          fin,
          ...(activeRapport.hasLimite
            ? { limite }
            : {}),
        },
        signal,
      ),
    [
      rapportKey,
      debut,
      fin,
      limite,
      activeRapport.hasLimite,
    ],
  );

  const {
    data,
    error,
    loading,
    refresh,
  } = useRequest(fetcher);

  const rows = Array.isArray(data)
    ? data
    : null;

  const columns = useMemo(() => {
    if (!rows?.length) return [];

    return Object.keys(rows[0]);
  }, [rows]);

  const objectEntries = useMemo(() => {
    if (
      !data ||
      Array.isArray(data) ||
      typeof data !== "object"
    ) {
      return [];
    }

    return Object.entries(data);
  }, [data]);

  const ActiveIcon = activeRapport.icon;

  return (
    <div className="min-w-0 space-y-6">
      <PageHeading
        title="Rapports et analyses"
        description="Analysez les ventes, les délais, les stocks et les indicateurs économiques du restaurant."
      >
        <button
          type="button"
          className={secondaryButton}
          onClick={refresh}
          disabled={loading}
        >
          <RefreshCw
            size={17}
            className={
              loading ? "animate-spin" : ""
            }
          />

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
          value={
            loading
              ? "—"
              : rows
                ? rows.length
                : objectEntries.length
          }
          icon={BarChart3}
          tone="bg-stone-100 text-stone-600"
        />
      </div>
      <Panel title="Paramètres du rapport">
        <div
          className="grid items-end gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[minmax(220px,1.4fr)_1fr_1fr_120px_auto]"
        >
          <Field label="Type de rapport">
            <select
              className={inputStyle}
              value={rapportKey}
              onChange={(e) =>
                setRapportKey(e.target.value)
              }
            >
              {[
                "Ventes",
                "Commandes",
                "Opérations",
                "Finance & Stock",
              ].map((group) => (
                <optgroup
                  key={group}
                  label={group}
                >
                  {RAPPORTS.filter(
                    (r) => r.group === group,
                  ).map((r) => (
                    <option
                      key={r.key}
                      value={r.key}
                    >
                      {r.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          <Field label="Date début">
            <input
              type="date"
              className={inputStyle}
              value={debut}
              max={fin}
              onChange={(e) => {
                if (
                  e.target.value &&
                  e.target.value <= fin
                ) {
                  setDebut(e.target.value);
                }
              }}
            />
          </Field>
          <Field label="Date fin">
            <input
              type="date"
              className={inputStyle}
              value={fin}
              min={debut}
              onChange={(e) => {
                if (
                  e.target.value &&
                  e.target.value >= debut
                ) {
                  setFin(e.target.value);
                }
              }}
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
                setLimite(
                  Math.min(
                    100,
                    Math.max(
                      1,
                      Number(e.target.value) || 10,
                    ),
                  ),
                )
              }
            />
          </Field>
          <button
            type="button"
            className={secondaryButton}
            onClick={() => {
              const dates = defaultDates();

              setDebut(dates.debut);
              setFin(dates.fin);
              setLimite(10);
            }}
          >
            30 derniers jours
          </button>
        </div>
      </Panel>
      {loading ? (
        <Panel>
          <Loading />
        </Panel>
      ) : error ? (
        <ErrorNotice
          message={error}
          retry={refresh}
        />
      ) : (
        <>
          {data &&
            (!rows || rows.length > 0) && (
              <ReportCharts
                reportKey={rapportKey}
                data={data}
              />
            )}
          <Panel
            title="Données détaillées"
            action={
              <button
                type="button"
                className={secondaryButton}
                onClick={() =>
                  setShowTable((value) => !value)
                }
              >
                {showTable
                  ? "Masquer"
                  : "Afficher"}
              </button>
            }
          >
            {showTable && (
              <>
                {rows ? (
                  <>
                    {!rows.length ? (
                      <Empty
                        icon={ActiveIcon}
                        title="Aucune donnée sur cette période"
                        description="Modifiez les dates ou sélectionnez un autre rapport."
                      />
                    ) : (
                      <DataExplorer
                        rows={rows}
                        key={rapportKey+debut+fin}
                        placeholder="Rechercher dans les données du rapport…"
                        searchValue={r=>columns.map(c=>formatValue(r[c],c,rapportKey))}
                        columns={columns.map(c=>({label:reportColumnLabel(c,rapportKey),value:r=>r[c]}))}
                        exportName={"rapport-"+rapportKey}
                      >
                        {visible => <div className="overflow-x-auto">
                        <table className="w-full min-w-[680px] border-collapse text-left">
                          <thead className="bg-platelio-subtle">
                            <tr>
                              {columns.map((col) => (
                                <th
                                  key={col}
                                  scope="col"
                                  className={tableHead}
                                >
                                  {reportColumnLabel(col, rapportKey)}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-platelio-border">
                            {visible.map((row, index) => (
                              <tr
                                key={row.id ?? index}
                                className="hover:bg-platelio-background/70"
                              >
                                {columns.map((col) => (
                                  <td
                                    key={col}
                                    className={tableCell}
                                  >
                                    {formatValue(
                                      row[col],
                                      col,
                                      rapportKey,
                                    )}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>}
                      </DataExplorer>
                    )}
                    <div
                      className="border-t border-platelio-border px-5 py-4 text-sm text-platelio-muted"
                    >
                      {rows.length} ligne(s) —{" "}
                      {activeRapport.label}
                    </div>
                  </>
                ) : objectEntries.length ? (
                  <DataExplorer
                    rows={objectEntries.map(([key,value])=>({key,value}))}
                    placeholder="Indicateur, valeur…"
                    searchValue={r=>[formatLabel(r.key),formatValue(r.value,r.key,rapportKey)]}
                    columns={[{label:"Indicateur",value:r=>formatLabel(r.key)},{label:"Valeur",key:"value"}]}
                    exportName={"rapport-"+rapportKey}
                  >
                    {visible=><div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
                    {visible.map(({key,value})=><div
                    key={key}
                    className="rounded-xl border border-platelio-border bg-platelio-subtle/50 p-4"
                  >
                    <p className="text-xs font-medium text-platelio-muted">
                      {formatLabel(key)}
                    </p>
                    <p className="mt-1 text-xl font-bold">
                      {formatValue(value,key,rapportKey)}
                    </p>
                  </div>)}
                  </div>}
                  </DataExplorer>
                ) : (
                  <Empty
                    icon={ActiveIcon}
                    title="Aucune donnée disponible"
                  />
                )}
              </>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
