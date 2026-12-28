import TableVisitModal from "../components/TableVisitModal";
import QrSearch from "../../../components/QrSearch";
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
  Users,
} from "lucide-react";
import { getClient, getReservations, getTables, reservationAction, getReservationByRef, reservationPdf } from "../api/salleApi";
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
  terminer: {
    title:"Libérer la table",
    label:"Confirmer le départ",
    done:"Visite terminée, table libérée.",
    text:name=>`Le système confirme qu’aucun montant ne reste dû. Confirmez que ${name} a quitté sa table.`
  },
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
  arriver: "Arrivée validée. Remettez le bon QR au client.",
  honorer: "Client installé à sa table.",
  terminer: "Visite terminée, table libérée.",
};

export default function Reservations({ newOrderPath = null, role = "RESPONSABLE" }) {
  const canCaisse = role !== "SERVEUR";
  const canSalle = role !== "CAISSIER";
  const tablesRequest = useRequest(getTables, 5000);
  const tables = useMemo(() => tablesRequest.data ?? [], [tablesRequest.data]);
  const [visit,setVisit]=useState(null);
  const [scan,setScan]=useState(null);
  const [clock,setClock]=useState(Date.now());
  useEffect(()=>{
    const id=setInterval(()=>setClock(Date.now()),15000);
    return ()=>clearInterval(id);
  },[]);
  const [date, setDate] = useState("");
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
  const state = useRequest(load, 15000);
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
  const scanned = scan;
  useEffect(()=>{
    if(!scan?.reference)return;
    let active=true;
    const tick=()=>getReservationByRef(scan.reference).then(r=>active&&setScan(old=>old?.id===r.id?{...old,...r}:old)).catch(()=>{});
    const timer=setInterval(tick,15000);
    return()=>{
    active=false;
    clearInterval(timer);
  };
  },[scan?.reference]);
  const covers = rows.filter((r) => isActive(r.statut)).reduce((sum, r) => sum + r.nombrePersonnes, 0);
  const count = (value) => rows.filter((r) => r.statut === value).length;

  function saved() {
    setForm(false);
    setSuccess("Réservation confirmée. Le bon QR sera disponible à l’arrivée du client.");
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
      const updated=await reservationAction(reservation.id, action);
      setScan(prev=>prev?.id===reservation.id?{...updated,clientName:prev.clientName}:prev);
      setSuccess(done);
      setSelected(null);
      refresh();tablesRequest.refresh();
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

  function rowActions(r) {
    const start = new Date(r.dateHeure).getTime(), end = new Date(r.fin).getTime();
    const arrivalWindow = clock>=start-15*60000 && clock<start+15*60000;
    const t=tables.find(t=>t.id===r.tableId);
    const v=t?.visite?.reservationId===r.id?t.visite:null;
    return <div className="flex flex-wrap justify-end gap-2">
      {canCaisse && ["ARRIVEE","HONOREE","TERMINEE"].includes(r.statut) && <button
        className={small}
        onClick={()=>reservationPdf(r.id,r.reference).catch(e=>setMutationError(errorMessage(e)))}
      >Imprimer bon QR</button>}
      {canCaisse && r.statut==="EN_ATTENTE" && <>
        <button className={small} disabled={busy||!r.tableId} onClick={()=>run(r,"confirmer")}>Confirmer</button>
        <button className={small} onClick={()=>setAssign(r)}>Attribuer la table</button>
      </>}
      {canCaisse && r.statut==="CONFIRMEE" && <button
        className={primaryButton}
        disabled={busy||!arrivalWindow}
        title="De 15 min avant à 15 min après l’heure prévue"
        onClick={()=>run(r,"arriver")}
      >Valider l’arrivée</button>}
      {canSalle && r.statut==="ARRIVEE" && <button
        className={primaryButton}
        disabled={busy||clock<start||clock>=end}
        onClick={()=>run(r,"honorer")}
      >Installer à table</button>}
      {canSalle && r.statut==="HONOREE" && newOrderPath && t?.commandePossible && v && !tablesRequest.error && <Link className={small} to={orderUrlFor(r)}>Prendre la commande</Link>}
      {canSalle && r.statut==="HONOREE" && v && <>
        <span className={`self-center text-xs ${v.liberable?"text-emerald-700":"text-amber-800"}`}>
          {v.motif}
        </span>
        <button className={small} onClick={()=>setVisit({
        tableId:t.id,
        visitId:v.id,
        reservation:r
      })}>Suivre</button>
        <button
          className={small}
          disabled={busy||!v.liberable||!!tablesRequest.error}
          onClick={()=>run(r,"terminer")}
        >Client parti</button>
      </>}
      {canCaisse && ["EN_ATTENTE","CONFIRMEE","ARRIVEE"].includes(r.statut) && <button className={small} disabled={busy} onClick={()=>run(r,"annuler")}>Annuler</button>}
    </div>;
  }

  return (
    <div className="space-y-6">
      <PageHeading
        title="Réservations"
        description={canCaisse ? "Réservations téléphoniques, validation des arrivées et bons QR." : "Scannez le bon remis par la caisse, installez le client et confirmez son départ."}
      >
        <div className="flex flex-wrap gap-2">
          {canSalle && <Link to="../salle" className={secondaryButton}>
            <LayoutGrid size={18} /> Plan de salle
          </Link>}
          {canCaisse && <button type="button" className={primaryButton} onClick={() => setForm(true)}>
            <Plus size={19} /> Nouvelle réservation
          </button>}
        </div>
      </PageHeading>
      <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
      <ErrorNotice message={selected ? "" : mutationError} />
      {state.data && state.error && <ErrorNotice message={state.error} retry={refresh} />}
      {tablesRequest.error && <ErrorNotice message={tablesRequest.error} retry={tablesRequest.refresh} />}
      {state.data && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <CountCard
            label="Réservations"
            value={rows.length}
            icon={CalendarDays}
            tone="bg-platelio-cream text-platelio-primary"
          />
          <CountCard
            label="En attente"
            value={count("EN_ATTENTE")}
            icon={Clock}
            tone="bg-amber-50 text-amber-700"
          />
          <CountCard
            label="Confirmées"
            value={count("CONFIRMEE")}
            icon={CheckCircle2}
            tone="bg-sky-50 text-sky-700"
          />
          <CountCard
            label="Couverts attendus"
            value={covers}
            icon={Users}
            tone="bg-emerald-50 text-emerald-700"
          />
        </div>
      )}
      <QrSearch
        placeholder={"Scanner ou coller le texte QR / référence de réservation"}
        onScan={async ref=>{
        const r=await getReservationByRef(ref);
        const c=await getClient(r.clientId);
        setScan({...r,clientName:[c.prenom,c.nom].filter(Boolean).join(" ")});
      }}
      />
      {scanned&&<Panel>
        <div className="space-y-2 p-4">
          <strong>{scanned.reference} · {scanned.clientName} · {RESERVATION_STATUS[scanned.statut]?.label}</strong>
          <p>{formatDateTime(scanned.dateHeure)} – {formatTime(scanned.fin)} · Table {tableNumber[scanned.tableId]??scanned.tableId} · {scanned.nombrePersonnes} pers.</p>
          <p>Frais : {scanned.fraisReservation} MAD</p>
          {scanned.statut==="NON_HONOREE"&&<p className="text-red-700">Réservation expirée.</p>}
          {scanned.statut==="HONOREE"&&<p className="text-amber-800">
        {clock>=new Date(scanned.fin).getTime()?"Créneau dépassé":Math.ceil((new Date(scanned.fin).getTime()-clock)/60000)+" min restantes"}
      </p>}
          {rowActions(scanned)}
          <button className={secondaryButton} onClick={()=>setScan(null)}>Fermer</button>
        </div>
      </Panel>}
      <Panel>
        <div
          className="grid items-end gap-3 border-b border-platelio-border p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[1fr_1fr_auto_auto]"
        >
          <Field label="Date">
            <input
              className={inputStyle}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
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
            <RefreshCw size={17} className={(state.loading || state.refreshing) ? "animate-spin" : ""} /> Actualiser
          </button>
        </div>
        {state.loading ? (
          <Loading />
        ) : !state.data && state.error ? (
          <div className="p-5">
            <ErrorNotice state contained message={state.error} retry={refresh} />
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
                placeholder="Rechercher par nom du client, table, date, statut…"
                searchValue={(r) => [
                  name(r.clientId), clients[r.clientId]?.telephone,
                  r.dateHeure,
                  formatDateTime(r.dateHeure),
                  r.nombrePersonnes,
                  r.tableId ? "Table " + (tableNumber[r.tableId] ?? r.tableId) : "À attribuer",
                  RESERVATION_STATUS[r.statut]?.label,
                  r.notes, r.reference,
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
                          
                          return (
                            <tr key={r.id} className="hover:bg-platelio-background/70">
                              <td className={tableCell}>
                                <p className="font-semibold">{formatTime(r.dateHeure)} – {formatTime(r.fin)}</p>
                                <p className="text-xs text-platelio-muted">
                                  {r.reference}
                                </p>
                                <p className="text-xs">{r.fraisReservation} MAD</p>
                                {r.statut==="HONOREE"&&<p className="text-xs text-amber-700">
                                  {clock>=new Date(r.fin).getTime()?"Créneau dépassé":Math.ceil((new Date(r.fin).getTime()-clock)/60000)+" min restantes"}
                                </p>}
                                {!date && <p className="mt-0.5 text-xs text-platelio-muted">
                                  {formatDateTime(r.dateHeure)}
                                </p>}
                              </td>
                              <td className={tableCell}>
                                <p className="font-semibold">{name(r.clientId)}</p>
                                {canCaisse&&<p className="text-xs text-platelio-muted">
                                  {clients[r.clientId]?.telephone}
                                </p>}
                                {r.notes && (
                                  <p
                                    className="mt-0.5 max-w-[240px] truncate text-xs text-platelio-muted"
                                    title={r.notes}
                                  >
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
                                {rowActions(r)}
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
      {visit && <TableVisitModal
        table={tables.find(t=>t.id===visit.tableId)}
        visitId={visit.visitId}
        role={role}
        stale={!!tablesRequest.error}
        newOrderPath={newOrderPath}
        onClose={()=>setVisit(null)}
        onChanged={()=>{
        refresh();
        tablesRequest.refresh();
      }}
        onDepart={()=>{
        setVisit(null);
        run(visit.reservation,"terminer");
      }}
      />}
      {form && <ReservationForm onClose={() => setForm(false)} onSaved={saved} />}
      {assign && <AssignTableDialog
        reservation={assign}
        tables={tables}
        onClose={() => setAssign(null)}
        onAssigned={assigned}
      />}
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
