import DataExplorer from "../../shared/DataExplorer";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  LayoutGrid,
  Plus,
  RefreshCw,
  UserCheck,
  UserX,
  Users,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { getClient, getReservations, getTables, reservationAction } from "../api/salleApi";
import useRequest from "../hooks/useRequest";
import { Empty, ErrorNotice, Field, Loading, PageHeading, Panel, SuccessNotice } from "../components/AdminUI";
import AssignTableDialog from "../components/AssignTableDialog";
import ConfirmDialog from "../components/ConfirmDialog";
import ReservationForm from "../components/ReservationForm";
import { CountCard, StatusPill } from "../components/SalleUI";
import { RESERVATION_STATUS, formatDateTime, formatTime, isActive, todayISO } from "../salleUtils";
import { errorMessage } from "../utils";
import { inputStyle, primaryButton, secondaryButton, tableCell, tableHead } from "../styles";

const CONFIRM = {
  annuler: {
    title: "Annuler la réservation",
    label: "Annuler la réservation",
    done: "La réservation a été annulée.",
    text: (name) =>
      `La réservation de ${name} sera annulée et la table sera libérée sur ce créneau. Cette action est définitive.`,
  },
  "non-honoree": {
    title: "Marquer comme non honorée",
    label: "Confirmer",
    done: "La réservation a été marquée comme non honorée.",
    text: (name) => `${name} ne s'est pas présenté. Cette action est définitive.`,
  },
};

const DIRECT = {
  confirmer: "La réservation a été confirmée.",
  honorer: "La réservation a été marquée comme honorée.",
};

export default function Reservations({ newOrderPath = null }) {
  const tablesRequest = useRequest(getTables);
  const tables = useMemo(() => tablesRequest.data ?? [], [tablesRequest.data]);
  const [date, setDate] = useState(todayISO());
  const [statut, setStatut] = useState("");

  const [clients, setClients] = useState({});
  const [form, setForm] = useState(false);
  const [assign, setAssign] = useState(null);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [mutationError, setMutationError] = useState("");
  const [success, setSuccess] = useState("");

  // Même gestion du chargement et des erreurs que les autres pages.
  const load = useCallback(
    () => getReservations({ date: date || undefined, statut: statut || undefined }),
    [date, statut],
  );
  const state = useRequest(load);
  const { refresh } = state;

  // Noms des clients : l'API ne renvoie que clientId, on les charge une seule fois chacun.
  useEffect(() => {
    const missing = [...new Set((state.data ?? []).map((r) => r.clientId))].filter((id) => !clients[id]);
    if (!missing.length) return;
    let cancelled = false;
    Promise.allSettled(missing.map(getClient)).then((results) => {
      if (cancelled) return;
      setClients((prev) => {
        const next = { ...prev };
        results.forEach((res, i) => {
          next[missing[i]] = res.status === "fulfilled" ? res.value : { nom: `#${missing[i]}` };
        });
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [state.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const name = (id) => {
    const c = clients[id];
    return c ? `${c.prenom ?? ""} ${c.nom}`.trim() : "…";
  };
  const tableNumber = useMemo(() => Object.fromEntries(tables.map((t) => [t.id, t.numero])), [tables]);
  const rows = state.data ?? [];
  const covers = rows.filter((r) => isActive(r.statut)).reduce((sum, r) => sum + r.nombrePersonnes, 0);
  const count = (value) => rows.filter((r) => r.statut === value).length;

  function saved() {
    setForm(false);
    setSuccess("La réservation a été créée.");
    refresh();
  }

  function assigned() {
    setAssign(null);
    setSuccess("La table a été attribuée.");
    refresh();
  }

  async function execute(reservation, action, done) {
    if (busy) return;
    setBusy(true);
    setMutationError("");
    try {
      await reservationAction(reservation.id, action);
      setSuccess(done);
      setSelected(null);
      refresh();
    } catch (err) {
      setMutationError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function run(reservation, action) {
    setMutationError("");
    if (CONFIRM[action]) setSelected({ reservation, action });
    else execute(reservation, action, DIRECT[action]);
  }

  function orderUrlFor(reservation) {
    const params = new URLSearchParams({ reservationId: String(reservation.id) });
    if (reservation.tableId) params.set("tableId", String(reservation.tableId));
    if (reservation.clientId) params.set("clientId", String(reservation.clientId));
    return `${newOrderPath}?${params.toString()}`;
  }

  const small = `${secondaryButton} px-3 text-xs`;

  return (
    <div className="space-y-6">
      <PageHeading title="Réservations" description="Planifiez les arrivées, attribuez les tables et suivez les présences.">
        <div className="flex flex-wrap gap-2">
          <Link to="../salle" className={secondaryButton}>
            <LayoutGrid size={18} /> Plan de salle
          </Link>
          <button type="button" className={primaryButton} onClick={() => setForm(true)}>
            <Plus size={19} /> Nouvelle réservation
          </button>
        </div>
      </PageHeading>
      <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
      <ErrorNotice message={selected ? "" : mutationError} />

      {state.data && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <CountCard label="Réservations" value={rows.length} icon={CalendarDays} tone="bg-platelio-cream text-platelio-primary" />
          <CountCard label="En attente" value={count("EN_ATTENTE")} icon={Clock} tone="bg-amber-50 text-amber-700" />
          <CountCard label="Confirmées" value={count("CONFIRMEE")} icon={CheckCircle2} tone="bg-sky-50 text-sky-700" />
          <CountCard label="Couverts attendus" value={covers} icon={Users} tone="bg-emerald-50 text-emerald-700" />
        </div>
      )}

      <Panel>
        <div className="grid items-end gap-3 border-b border-platelio-border p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[1fr_1fr_auto_auto]">
          <Field label="Date">
            <input className={inputStyle} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Statut">
            <select className={inputStyle} value={statut} onChange={(e) => setStatut(e.target.value)}>
              <option value="">Tous les statuts</option>
              {Object.entries(RESERVATION_STATUS).map(([value, item]) => (
                <option key={value} value={value}>{item.label}</option>
              ))}
            </select>
          </Field>
          <button type="button" className={secondaryButton} onClick={() => setDate(todayISO())}>
            Aujourd'hui
          </button>
          <button
            type="button"
            className={secondaryButton}
            onClick={() => {
              refresh();
              tablesRequest.refresh();
            }}
          >
            <RefreshCw size={17} className={state.loading ? "animate-spin" : ""} /> Actualiser
          </button>
        </div>
        {state.loading ? (
          <Loading />
        ) : state.error ? (
          <div className="p-5">
            <ErrorNotice message={state.error} retry={refresh} />
          </div>
        ) : (
          <>
            {!rows.length ? (
              <Empty
                icon={CalendarDays}
                title="Aucune réservation"
                description="Aucune réservation pour ces filtres. Créez-en une ou changez la date."
              />
            ) : (
              <DataExplorer
                rows={rows}
                key={date + statut}
                placeholder="Client, table, date, statut, notes…"
                searchValue={(r) => [
                  name(r.clientId),
                  r.dateHeure,
                  formatDateTime(r.dateHeure),
                  r.nombrePersonnes,
                  r.tableId ? "Table " + (tableNumber[r.tableId] ?? r.tableId) : "À attribuer",
                  RESERVATION_STATUS[r.statut]?.label,
                  r.notes,
                ]}
                columns={[
                  { label: "Date et heure de réservation", value: (r) => formatDateTime(r.dateHeure) },
                  { label: "Client", value: (r) => name(r.clientId) },
                  { label: "Nombre de couverts", key: "nombrePersonnes" },
                  { label: "Table", value: (r) => tableNumber[r.tableId] ?? r.tableId },
                  { label: "Statut", value: (r) => RESERVATION_STATUS[r.statut]?.label },
                  { label: "Notes", key: "notes" },
                ]}
                exportName="reservations"
              >
                {(visible) => (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[860px] border-collapse text-left">
                      <thead className="bg-platelio-subtle">
                        <tr>
                          <th scope="col" className={tableHead}>Arrivée</th>
                          <th scope="col" className={tableHead}>Client</th>
                          <th scope="col" className={tableHead}>Couverts</th>
                          <th scope="col" className={tableHead}>Table</th>
                          <th scope="col" className={tableHead}>Statut</th>
                          <th scope="col" className={`${tableHead} text-right`}>Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-platelio-border">
                        {visible.map((r) => {
                          const canOrder = Boolean(
                            newOrderPath && (r.statut === "CONFIRMEE" || r.statut === "HONOREE"),
                          );
                          return (
                            <tr key={r.id} className="hover:bg-platelio-background/70">
                              <td className={tableCell}>
                                <p className="font-semibold">{formatTime(r.dateHeure)}</p>
                                {!date && <p className="mt-0.5 text-xs text-platelio-muted">{formatDateTime(r.dateHeure)}</p>}
                              </td>
                              <td className={tableCell}>
                                <p className="font-semibold">{name(r.clientId)}</p>
                                {r.notes && (
                                  <p className="mt-0.5 max-w-[240px] truncate text-xs text-platelio-muted" title={r.notes}>
                                    {r.notes}
                                  </p>
                                )}
                              </td>
                              <td className={tableCell}>{r.nombrePersonnes}</td>
                              <td className={tableCell}>
                                {r.tableId ? (
                                  `Table ${tableNumber[r.tableId] ?? r.tableId}`
                                ) : (
                                  <span className="text-platelio-muted">À attribuer</span>
                                )}
                              </td>
                              <td className={tableCell}>
                                <StatusPill status={r.statut} map={RESERVATION_STATUS} />
                              </td>
                              <td className={tableCell}>
                                <div className="flex flex-wrap justify-end gap-2">
                                  {r.statut === "EN_ATTENTE" && (
                                    <button type="button" className={small} disabled={busy} onClick={() => run(r, "confirmer")}>
                                      <CheckCircle2 size={15} /> Confirmer
                                    </button>
                                  )}
                                  {isActive(r.statut) && (
                                    <button type="button" className={small} onClick={() => setAssign(r)}>
                                      <LayoutGrid size={15} /> Table
                                    </button>
                                  )}
                                  {r.statut === "CONFIRMEE" && (
                                    <button type="button" className={small} disabled={busy} onClick={() => run(r, "honorer")}>
                                      <UserCheck size={15} /> Honorée
                                    </button>
                                  )}
                                  {r.statut === "CONFIRMEE" && (
                                    <button type="button" className={small} onClick={() => run(r, "non-honoree")}>
                                      <UserX size={15} /> Non honorée
                                    </button>
                                  )}
                                  {canOrder && (
                                    <Link to={orderUrlFor(r)} className={`${small} text-platelio-primary`}>
                                      <UtensilsCrossed size={15} /> Commander
                                    </Link>
                                  )}
                                  {isActive(r.statut) && (
                                    <button type="button" className={`${small} text-platelio-primary`} onClick={() => run(r, "annuler")}>
                                      <XCircle size={15} /> Annuler
                                    </button>
                                  )}
                                  {!isActive(r.statut) && !canOrder && (
                                    <span className="text-xs text-platelio-muted">—</span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </DataExplorer>
            )}
            <div className="border-t border-platelio-border px-5 py-4 text-sm text-platelio-muted">
              {rows.length} réservation(s)
            </div>
          </>
        )}
      </Panel>

      {form && <ReservationForm onClose={() => setForm(false)} onSaved={saved} />}
      {assign && <AssignTableDialog reservation={assign} tables={tables} onClose={() => setAssign(null)} onAssigned={assigned} />}
      {selected && (
        <ConfirmDialog
          title={CONFIRM[selected.action].title}
          description={CONFIRM[selected.action].text(name(selected.reservation.clientId))}
          label={CONFIRM[selected.action].label}
          busy={busy}
          error={mutationError}
          onClose={() => setSelected(null)}
          onConfirm={() => execute(selected.reservation, selected.action, CONFIRM[selected.action].done)}
        />
      )}
    </div>
  );
}
