import { useCallback, useState } from "react";
import {
  Wallet,
  CalendarDays,
  Truck,
  ShoppingBag,
  UtensilsCrossed,
  RefreshCw,
  ArrowLeft,
  ChevronRight,
} from "lucide-react";
import { caisseApi } from "./caisseApi";
import { RevenueHistoryCharts, RevenueDayCharts } from "./RevenueCharts";
import useRequest from "../dashboards/admin/hooks/useRequest";
import useOrderPoll from "../orders/useOrderPoll";
import { staffOrders } from "../orders/orderApi";
import OrderDetail from "../orders/OrderDetail";
import { dateOrder, modes } from "../orders/orderStatusUtils";
import { formatPrice } from "../client/cart";
import {
  ErrorNotice,
  Field,
  Loading,
  PageHeading,
  Panel,
} from "../dashboards/admin/components/AdminUI";
import {
  panelStyle,
  inputStyle,
  secondaryButton,
  primaryButton,
} from "../dashboards/admin/styles";
import { DataTable } from "../dashboards/shared/DataExplorer";
import { allPages } from "../dashboards/shared/dataTools";
import { useDashboardPreferences } from "../dashboards/shared/dashboardPreferences";
import { useAuth } from "../context/AuthContext";
import Modal from "../components/Modal";

function dateLabel(value) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(value + "T00:00:00Z"));
}

function Summary({ jour, title }) {
  const entries = [
    {
      label: "Sur place",
      value: jour.surPlace,
      icon: UtensilsCrossed,
    },
    {
      label: "À emporter",
      value: jour.aEmporter,
      icon: ShoppingBag,
    },
    {
      label: "Livraison",
      value: jour.livraison,
      icon: Truck,
    },
  ];

  return (
    <div className="space-y-3">
      <div
        className={`${panelStyle} flex flex-wrap items-center justify-between gap-4 bg-platelio-accent-soft/50 p-5 sm:p-6`}
      >
        <div>
          <p className="text-sm font-semibold text-platelio-muted">
            {title} · {dateLabel(jour.date)}
          </p>
          <p className="mt-2 text-3xl font-extrabold text-platelio-primary sm:text-4xl">
            {formatPrice(jour.total)}
          </p>
          <p className="mt-1 text-sm text-platelio-muted">
            {jour.nombre} commande(s) encaissée(s)
          </p>
        </div>
        <Wallet size={36} className="text-platelio-primary" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {entries.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className={`${panelStyle} flex items-center gap-3 p-4`}
          >
            <span
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-platelio-accent-soft text-platelio-primary"
            >
              <Icon size={20} />
            </span>
            <div className="min-w-0">
              <p className="text-sm text-platelio-muted">{label}</p>
              <strong className="break-words text-lg">
                {formatPrice(value)}
              </strong>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const dayColumns = [
  {
    label: "Date d’encaissement",
    value: (j) => j.date,
    render: (j) => <strong>{dateLabel(j.date)}</strong>,
  },
  { label: "Commandes encaissées", key: "nombre" },
  {
    label: "Sur place (DH)",
    key: "surPlace",
    render: (j) => formatPrice(j.surPlace),
  },
  {
    label: "À emporter (DH)",
    key: "aEmporter",
    render: (j) => formatPrice(j.aEmporter),
  },
  {
    label: "Livraison (DH)",
    key: "livraison",
    render: (j) => formatPrice(j.livraison),
  },
  {
    label: "Total encaissé (DH)",
    key: "total",
    render: (j) => (
      <strong className="text-platelio-primary whitespace-nowrap">
        {formatPrice(j.total)}
      </strong>
    ),
  },
];
const orderColumns = [
  { label: "Référence de commande", key: "numero" },
  { label: "Mode de consommation", value: (c) => modes[c.mode] ?? c.mode },
  { label: "Livreur", key: "livreur" },
  { label: "Auteur du mouvement", key: "caissier" },
  { label: "Mouvement", value: (c) => ({
    ENCAISSEMENT: "Encaissement",
    REMBOURSEMENT: "Remboursement",
    REENCAISSEMENT: "Réencaissement"
  }[c.type] ?? c.type) },
  {
    label: "Date et heure du mouvement",
    value: (c) => dateOrder(c.dateEncaissement),
  },
  { label: "N° de reçu", key: "encaissementId" },
  {
    label: "Montant net (DH)",
    key: "montant",
    render: (c) => (
      <strong
        className={"whitespace-nowrap "+(Number(c.montant)<0?"text-red-700":"text-platelio-primary")}
      >
        {formatPrice(c.montant)}
      </strong>
    ),
  },
];

const emptyHistory = {
  debut: "",
  fin: "",
  mode: "",
  min: "",
  max: "",
  minOrders: "",
};
const emptyDetail = { mode: "", cashier: "", driver: "", min: "", max: "" };
const modeField = {
  SUR_PLACE: "surPlace",
  A_EMPORTER: "aEmporter",
  LIVRAISON: "livraison",
};

function ModeField({ value, onChange }) {
  return (
    <Field label="Mode de consommation">
      <select
        className={inputStyle}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Tous les modes</option>
        {Object.entries(modes).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </Field>
  );
}
function NumberField({ label, value, onChange, step = "0.01" }) {
  return (
    <Field label={label}>
      <input
        className={inputStyle}
        type="number"
        step={step}
        min="0"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="—"
      />
    </Field>
  );
}
function amountMatches(value, filters) {
  return (
    (filters.min === "" || Number(value) >= Number(filters.min)) &&
    (filters.max === "" || Number(value) <= Number(filters.max))
  );
}

function DailyDialog({ date, onClose }) {
  const { user } = useAuth() || {};
  const [view, setView] = useState("summary");
  const [selected, setSelected] = useState(null);
  const [filters, setFilters] = useState(emptyDetail);
  const prefs = useDashboardPreferences();
  const load = useCallback(
    async (signal) => {
      const first = await caisseApi.jour(date, 1, signal, 100);
      const commandes = await allPages(
        async (p) =>
          p === 1
            ? first.commandes
            : (await caisseApi.jour(date, p, signal, 100)).commandes,
        signal,
      );
      return { jour: first.jour, commandes };
    },
    [date],
  );
  const req = useRequest(load);
  const detailLoader = useCallback(
    (signal) => staffOrders.detail(selected, signal),
    [selected],
  );
  const detail = useRequest(selected === null ? noop : detailLoader);
  const all = req.data?.commandes || [];
  const rows = all.filter(
    (c) =>
      (!filters.mode || c.mode === filters.mode) &&
      (!filters.cashier || String(c.caissierId) === filters.cashier) &&
      (!filters.driver ||
        (filters.driver === "none"
          ? c.livreurId == null
          : String(c.livreurId) === filters.driver)) &&
      amountMatches(c.montant, filters),
  );
  const cashiers = [
    ...new Map(all.map((c) => [c.caissierId, c.caissier])).entries(),
  ];
  const drivers = [
    ...new Map(
      all
        .filter((c) => c.livreurId != null)
        .map((c) => [c.livreurId, c.livreur]),
    ).entries(),
  ];
  const change = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
  const back = () => {
    if (view === "detail") {
      setSelected(null);
      setView("orders");
    } else setView("summary");
  };
  return (
    <Modal
      title={
        view === "detail"
          ? "Commande encaissée"
          : view === "orders"
            ? "Commandes du " + dateLabel(date)
            : "Recettes du " + dateLabel(date)
      }
      appearance="admin"
      wide="xl"
      scrollKey={view}
      onClose={onClose}
    >
      <div className="min-w-0 space-y-4 p-4 sm:p-6">
        {view !== "summary" && (
          <button type="button" className={secondaryButton} onClick={back}>
            <ArrowLeft size={17} />
            {" "}
            {view === "detail"
              ? "Retour aux commandes"
              : "Retour au récapitulatif"}
          </button>
        )}
        {view !== "detail" && (
          <button
            type="button"
            className={secondaryButton}
            onClick={req.refresh}
          >
            <RefreshCw size={17} /> Actualiser
          </button>
        )}
        <ErrorNotice message={req.error} retry={req.refresh} />
        {view === "detail" ? (
          detail.loading ? (
            <Loading />
          ) : (
            <>
              <ErrorNotice message={detail.error} retry={detail.refresh} />
              {detail.data && (
                <OrderDetail
                  order={detail.data}
                  appearance="staff"
                  canViewFacture={["RESPONSABLE", "CAISSIER"].includes(user?.role)}
                  userRole={user?.role}
                  onFactureChanged={req.refresh}
                />
              )}
            </>
          )
        ) : req.loading ? (
          <Loading />
        ) : (
          req.data &&
          (view === "summary" ? (
            <>
              <Summary jour={req.data.jour} title="Recettes de la journée" />
              {prefs?.showCharts !== false && (
                <RevenueDayCharts jour={req.data.jour} />
              )}
              <button
                type="button"
                className={primaryButton + " w-full"}
                onClick={() => setView("orders")}
              >
                Afficher les commandes du jour <ChevronRight size={18} />
              </button>
            </>
          ) : (
            <>
              <Panel title="Filtres des commandes">
                <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                  <ModeField
                    value={filters.mode}
                    onChange={(v) => change("mode", v)}
                  />
                  <Field label="Caissier">
                    <select
                      className={inputStyle}
                      value={filters.cashier}
                      onChange={(e) => change("cashier", e.target.value)}
                    >
                      <option value="">Tous les caissiers</option>
                      {cashiers.map(([id, name]) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Livreur">
                    <select
                      className={inputStyle}
                      value={filters.driver}
                      onChange={(e) => change("driver", e.target.value)}
                    >
                      <option value="">Tous les livreurs</option>
                      <option value="none">Sans livraison</option>
                      {drivers.map(([id, name]) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <NumberField
                    label="Montant minimal (DH)"
                    value={filters.min}
                    onChange={(v) => change("min", v)}
                  />
                  <NumberField
                    label="Montant maximal (DH)"
                    value={filters.max}
                    onChange={(v) => change("max", v)}
                  />
                  <button
                    type="button"
                    className={secondaryButton + " self-end"}
                    onClick={() => setFilters(emptyDetail)}
                  >
                    Réinitialiser
                  </button>
                </div>
              </Panel>
              {filters.min !== "" &&
                filters.max !== "" &&
                Number(filters.min) > Number(filters.max) && (
                  <ErrorNotice message="Le montant minimal dépasse le montant maximal." />
                )}
              <Panel title="Commandes encaissées">
                <DataTable
                  rows={rows}
                  rowKey={(c) => c.mouvementKey ?? c.id}
                  columns={orderColumns}
                  exportName={"encaissements-" + date}
                  placeholder="Référence, reçu, caissier, livreur, montant…"
                  searchValue={(c) => [
                    c.numero,
                    c.encaissementId,
                    c.type,
                    c.dateEncaissement,
                    dateOrder(c.dateEncaissement),
                    c.caissier,
                    c.livreur,
                    modes[c.mode],
                    c.montant,
                  ]}
                  actions={(c) => (
                    <button
                      type="button"
                      className={secondaryButton}
                      onClick={() => {
                        setSelected(c.id);
                        setView("detail");
                      }}
                    >
                      Détails
                    </button>
                  )}
                />
              </Panel>
            </>
          ))
        )}
      </div>
    </Modal>
  );
}
const noop = async () => null;

export default function CaisseRecettes() {
  const prefs = useDashboardPreferences();
  const [filters, setFilters] = useState(emptyHistory);
  const [selectedDate, setSelectedDate] = useState(null);
  const todayLoad = useCallback((signal) => caisseApi.jour("", 1, signal), []);
  const today = useOrderPoll(todayLoad);
  const historyLoad = useCallback(
    (signal) => allPages((p, s) => caisseApi.jours(p, s, 100), signal),
    [],
  );
  const history = useRequest(historyLoad);
  const change = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
  const valid =
    (!filters.debut || !filters.fin || filters.debut <= filters.fin) &&
    (filters.min === "" ||
      filters.max === "" ||
      Number(filters.min) <= Number(filters.max));
  const days = valid
    ? (history.data || []).filter(
        (j) =>
          (!filters.debut || j.date >= filters.debut) &&
          (!filters.fin || j.date <= filters.fin) &&
          (!filters.mode || Number(j[modeField[filters.mode]]) > 0) &&
          amountMatches(j.total, filters) &&
          (filters.minOrders === "" ||
            Number(j.nombre) >= Number(filters.minOrders)),
      )
    : [];
  function refresh() {
    today.refresh();
    history.refresh();
  }
  return (
    <div className="space-y-5 min-w-0">
      <PageHeading title="Caisse et recettes">
        <button type="button" className={secondaryButton} onClick={refresh}>
          <RefreshCw size={17} /> Actualiser
        </button>
      </PageHeading>
      <ErrorNotice message={today.error} retry={today.refresh} />
      {today.loading ? (
        <Loading />
      ) : (
        today.data && (
          <>
            <Summary jour={today.data.jour} title="Recettes du jour" />
            <div className="flex justify-end">
              <button
                type="button"
                className={primaryButton}
                onClick={() => setSelectedDate(today.data.jour.date)}
              >
                <CalendarDays size={18} /> Consulter aujourd’hui
              </button>
            </div>
            {prefs?.showCharts !== false && (
              <RevenueDayCharts jour={today.data.jour} />
            )}
          </>
        )
      )}
      <Panel title="Historique des recettes">
        <div className="grid gap-3 border-b border-platelio-border p-4 sm:grid-cols-2 xl:grid-cols-3">
          <Field label="Date de début">
            <input
              type="date"
              className={inputStyle}
              value={filters.debut}
              max={filters.fin || today.data?.jour.date}
              onChange={(e) => change("debut", e.target.value)}
            />
          </Field>
          <Field label="Date de fin">
            <input
              type="date"
              className={inputStyle}
              value={filters.fin}
              min={filters.debut || undefined}
              max={today.data?.jour.date}
              onChange={(e) => change("fin", e.target.value)}
            />
          </Field>
          <ModeField value={filters.mode} onChange={(v) => change("mode", v)} />
          <NumberField
            label="Recettes minimales (DH)"
            value={filters.min}
            onChange={(v) => change("min", v)}
          />
          <NumberField
            label="Recettes maximales (DH)"
            value={filters.max}
            onChange={(v) => change("max", v)}
          />
          <NumberField
            label="Nombre minimal de commandes"
            value={filters.minOrders}
            onChange={(v) => change("minOrders", v)}
            step="1"
          />
          <button
            type="button"
            className={secondaryButton}
            onClick={() => setFilters(emptyHistory)}
          >
            Réinitialiser les filtres
          </button>
          {!valid && (
            <ErrorNotice message="Vérifiez la période et les montants." />
          )}
        </div>
        <ErrorNotice message={history.error} retry={history.refresh} />
        {history.loading ? (
          <Loading />
        ) : (
          history.data && (
            <DataTable
              rows={days}
              columns={dayColumns.map((col, i) =>
                i === 0
                  ? {
                      ...col,
                      render: (j) => (
                        <button
                          type="button"
                          className="text-left font-bold text-platelio-primary hover:underline"
                          onClick={() => setSelectedDate(j.date)}
                        >
                          {dateLabel(j.date)}
                        </button>
                      ),
                    }
                  : col,
              )}
              exportName="recettes-journalieres"
              searchValue={(j) => [
                j.date,
                dateLabel(j.date),
                j.total,
                j.nombre,
                j.surPlace,
                j.aEmporter,
                j.livraison,
              ]}
              placeholder="Date, montant, nombre de commandes…"
              actions={(j) => (
                <button
                  type="button"
                  className={secondaryButton}
                  onClick={() => setSelectedDate(j.date)}
                >
                  Détails <ChevronRight size={16} />
                </button>
              )}
            />
          )
        )}
      </Panel>
      {prefs?.showCharts !== false && days.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">
            Recettes sur la période sélectionnée
          </h2>
          <RevenueHistoryCharts days={days} />
        </section>
      )}
      {selectedDate && (
        <DailyDialog
          key={selectedDate}
          date={selectedDate}
          onClose={() => setSelectedDate(null)}
        />
      )}
    </div>
  );
}
