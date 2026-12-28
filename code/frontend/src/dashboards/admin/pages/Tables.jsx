// Présente les tables et les actions de gestion de la salle.
import DataExplorer from "../../shared/DataExplorer";
import { matchesSearch } from "../../shared/dataTools";
import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, CheckCircle2, LayoutGrid, MapPin, Plus, RefreshCw, Search, ShoppingBag, Users, Wrench } from "lucide-react";
import { getTables, setTableStatus, getTarif, setTarif, setSupplement, getReservations, setTableType, releaseTable } from "../api/salleApi";
import TableVisitModal from "../components/TableVisitModal";
import ConfirmDialog from "../components/ConfirmDialog";
import { formatPrice } from "../../../client/cart";
import useRequest from "../hooks/useRequest";
import { Empty, ErrorNotice, Field, Loading, PageHeading, Panel, SuccessNotice } from "../components/AdminUI";
import { CountCard, StatusPill } from "../components/SalleUI";
import TableForm from "../components/TableForm";
import { TABLE_STATUS, TABLE_TYPE, isReservable, formatDateTime } from "../salleUtils";
import { errorMessage } from "../utils";
import { inputStyle, primaryButton, secondaryButton } from "../styles";

export default function Tables({
  canCreate = true,
  newOrderPath = null,
}) {
  const { data, error, loading, refreshing, refresh } = useRequest(getTables, 5000);
  const reservationsReq=useRequest(useCallback(()=>Promise.all([
    getReservations({statut:"CONFIRMEE"}),
    getReservations({statut:"HONOREE"}),
    getReservations({statut:"ARRIVEE"})
  ]).then(([a,b,c])=>[
    ...a,
    ...b,
    ...c
  ].filter(r=>r.tableId!=null)),[]), 15000);
  const tariff = useRequest(getTarif);
  const [prix,setPrix]=useState("");
  async function sauverPrix(){
    try{
    await setTarif(Number(prix));
    setPrix("");
    tariff.refresh();
    setSuccess("Tarif modifié.");
  }catch(e){
    setMutationError(errorMessage(e));
  }
  }
  async function sauverSupplement(id,prix){
    try{
    await setSupplement(id,Number(prix));
    refresh();
    setSuccess("Supplément modifié.");
  }catch(e){
    setMutationError(errorMessage(e));
  }
  }
  const [search, setSearch] = useState("");
  const [statut, setStatut] = useState("");
  const [type, setType] = useState("");
  const [form, setForm] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [mutationError, setMutationError] = useState("");
  const [success, setSuccess] = useState("");

  const [visit,setVisit]=useState(null);
  const [depart,setDepart]=useState(null);
  const openVisit = table => setVisit({tableId:table.id,visitId:table.visite.id});
  async function confirmDepart() {
    if (!depart || busyId) return;
    setBusyId(depart.id);setMutationError("");
    try {
      await releaseTable(depart.id,depart.visite.id);
      setDepart(null);
      setVisit(null);
      setSuccess("Départ confirmé. Table libérée.");
      refreshAll();
    }
    catch(e){setMutationError(errorMessage(e));}finally{setBusyId(null);}
  }
  const rows = useMemo(() => (data ?? []).filter((table) => {
    return matchesSearch([
      table.numero,
      table.localisation,
      table.capacite,
      table.statut,
      TABLE_STATUS[table.statut]?.label,
      TABLE_TYPE[table.typeUtilisation]?.label
    ], search) &&
      (!statut || table.statut === statut) && (!type || table.typeUtilisation === type);
  }), [data, search, statut, type]);
  const count = (value) => data?.filter((table) => table.statut === value).length ?? 0;

  function saved(table) {
    setForm(false);
    setSuccess(`La table ${table.numero} a été créée.`);
    refresh();
  }

  function refreshAll() {
    refresh();
    reservationsReq.refresh();

  }

  async function changeType(table, value) {
    if (busyId || value === table.typeUtilisation) return;
    setBusyId(table.id); setMutationError(""); setSuccess("");
    try {
      await setTableType(table.id, value);
      setSuccess(`Type de la table ${table.numero} modifié.`);
      refreshAll();
    }
    catch (err) { setMutationError(errorMessage(err)); } finally { setBusyId(null); }
  }

  async function changeStatus(table, value) {
    if (busyId || value === table.statut) return;
    setBusyId(table.id);
    setMutationError("");
    try {
      await setTableStatus(table.id, value);
      setSuccess(`La table ${table.numero} est maintenant « ${TABLE_STATUS[value].label.toLocaleLowerCase("fr")} ».`);
      refresh();
    } catch (err) {
      setMutationError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading
        title="Plan de salle"
        description="Suivez l'état de chaque table et préparez le service."
      >
        <div className="flex flex-wrap gap-2">
          <Link to="../reservations" className={secondaryButton}><CalendarDays size={18} /> Réservations</Link>
          {newOrderPath && (
            <Link to={newOrderPath} className={primaryButton}><ShoppingBag size={18} /> Nouvelle commande</Link>
          )}
          {canCreate && (
            <button type="button" className={primaryButton} onClick={() => setForm(true)}><Plus size={19} /> Nouvelle table</button>
          )}
        </div>
      </PageHeading>
      <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
      <ErrorNotice message={mutationError} />
      {data && error && <ErrorNotice message={error} retry={refreshAll} />}
      {reservationsReq.error && <ErrorNotice message={reservationsReq.error} retry={reservationsReq.refresh} />}
      {data && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <CountCard
          label="Tables"
          value={data.length}
          icon={LayoutGrid}
          tone="bg-platelio-cream text-platelio-primary"
        />
        <CountCard
          label="Libres"
          value={count("LIBRE")}
          icon={CheckCircle2}
          tone="bg-emerald-50 text-emerald-700"
        />
        <CountCard
          label="Occupées"
          value={count("OCCUPEE")}
          icon={Users}
          tone="bg-red-50 text-red-700"
        />
        <CountCard
          label="Hors service"
          value={count("HORS_SERVICE")}
          icon={Wrench}
          tone="bg-stone-100 text-stone-600"
        />
      </div>}
      {canCreate && <Panel>
        <div className="flex flex-wrap items-end gap-3 p-4">
          <Field label="Frais de réservation par personne (MAD)">
            <input
              className={inputStyle}
              type="number"
              min="0"
              step="0.01"
              placeholder={String(tariff.data?.prix??0)}
              value={prix}
              onChange={e=>setPrix(e.target.value)}
            />
          </Field>
          <button className={primaryButton} disabled={prix===""} onClick={sauverPrix}>Enregistrer le tarif</button>
        </div>
      </Panel>}
      <Panel>
        <div
          className="grid items-end gap-3 border-b border-platelio-border p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[minmax(210px,1.5fr)_1fr_1fr_auto]"
        >
          <Field label="Recherche">
            <div className="relative">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-3.5 text-platelio-muted-light"
              />
              <input
                className={`${inputStyle} pl-9`}
                type="search"
                aria-label="Rechercher une table"
                placeholder="Numéro, emplacement, capacité…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                maxLength={50}
              />
            </div>
          </Field>
          <Field label="Statut">
            <select className={inputStyle} value={statut} onChange={(e) => setStatut(e.target.value)}>
              <option value="">Tous les statuts</option>
              {Object.entries(TABLE_STATUS).map(([value, item]) => <option key={value} value={value}>
                {item.label}
              </option>)}
            </select>
          </Field>
          <Field label="Type de table">
            <select className={inputStyle} value={type} onChange={e=>setType(e.target.value)}>
              <option value="">Tous les types</option>
              {Object.entries(TABLE_TYPE).map(([value,item])=><option key={value} value={value}>{item.label} ({data?.filter(t=>t.typeUtilisation===value).length??0})</option>)}
            </select>
          </Field>
          <button type="button" className={secondaryButton} onClick={refreshAll}><RefreshCw size={17} className={loading || refreshing ? "animate-spin" : ""} /> Actualiser</button>
        </div>
        {loading ? <Loading /> : !data && error ? <div className="p-5">
          <ErrorNotice message={error} retry={refreshAll} />
        </div> : data && <>
          {!rows.length
            ? <Empty
              icon={LayoutGrid}
              title="Aucune table trouvée"
              description="Modifiez vos filtres ou créez une table."
            />
            : <DataExplorer rows={rows} key={search + statut + type} hideSearch defaultSize={12}>
              {visible => <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3 2xl:grid-cols-4">
              {visible.map((table) => {
                  const v = table.visite;
                  const visits=(reservationsReq.data??[]).filter(r=>r.tableId===table.id&&[
                    "CONFIRMEE",
                    "HONOREE",
                    "ARRIVEE"
                  ].includes(r.statut)).sort((a,b)=>a.dateHeure.localeCompare(b.dateHeure));
                  const reserved=isReservable(table);
                  const present=visits.find(r=>r.statut==="HONOREE");const next=visits.find(r=>["CONFIRMEE","ARRIVEE"].includes(r.statut));
                  return (
                    <article
                      key={table.id}
                      className={`flex min-w-0 flex-col rounded-2xl border border-platelio-panel bg-white p-3.5 shadow-sm ${canCreate?"h-[435px]":"h-[315px]"}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 text-lg font-bold text-platelio-dark"><span
                          className={`grid h-10 w-10 place-items-center rounded-xl ${TABLE_STATUS[table.statut]?.tone ?? "bg-platelio-subtle"}`}
                        >
                          <LayoutGrid size={19} />
                        </span> Table {table.numero}</h3>
                        <StatusPill status={table.statut} map={TABLE_STATUS} />
                      </div>
                      <div
                        className="min-h-0 flex-1 overflow-y-auto text-sm text-platelio-dark/80 [scrollbar-width:thin]"
                      >
                        <div className="mt-3 space-y-1.5">
                          <p className="flex items-center gap-2"><Users size={16} /> {table.capacite} places</p>
                          <StatusPill status={table.typeUtilisation} map={TABLE_TYPE} />
                          {reserved ? <p>Supplément réservation : <b>
                          {formatPrice(table.supplementReservation||0)}
                        </b></p> : <p>Sans frais de réservation.</p>}
                          {canCreate&&reserved&&<form
                          className="flex items-end gap-2"
                          onSubmit={e=>{
                          e.preventDefault();
                          sauverSupplement(table.id,e.currentTarget.elements.prix.value);
                        }}
                        >
                          <label className="min-w-0 flex-1 text-xs">Supplément (MAD)<input
                          name="prix"
                          key={table.supplementReservation}
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          className={inputStyle}
                          defaultValue={table.supplementReservation||0}
                        /></label>
                          <button className={secondaryButton} type="submit">OK</button>
                        </form>}
                          {table.localisation && <p className="flex items-center gap-2"><MapPin size={16} /> {table.localisation}</p>}
                        </div>
                        {present&&<div className="mt-3 rounded-lg bg-emerald-50 p-2 text-sm text-emerald-800">Client présent · jusqu’à {formatDateTime(present.fin)}<Link className="ml-2 underline" to="../reservations">Visite</Link></div>}
                        {next&&<div className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-800">Prochain créneau : {formatDateTime(next.dateHeure)} – {formatDateTime(next.fin)}</div>}
                        {v && <div className="mt-2 space-y-1 rounded-xl bg-platelio-subtle p-2 text-xs">
                        <div className="font-bold">{v.commandes.length} commande(s) · visite</div>
                        <p className="flex justify-between gap-2">
                          <span>Encaissé</span>
                          <strong>
                            {formatPrice(v.paye)}
                          </strong>
                        </p>
                        <p className="flex justify-between gap-2">
                          <span>Reste à payer</span>
                          <strong>
                            {formatPrice(v.reste)}
                          </strong>
                        </p>
                        <p className={v.liberable?"font-semibold text-emerald-700":"text-amber-800"}>
                          {v.motif}
                        </p>
                      </div>}
                      </div>
                      <div className="mt-auto space-y-2 pt-4">
                        {canCreate && <Field label="Type de table">
                          <select
                            className={inputStyle}
                            value={table.typeUtilisation}
                            disabled={busyId===table.id || !["LIBRE","HORS_SERVICE"].includes(table.statut) || Boolean(present || next || v)}
                            onChange={e=>changeType(table,e.target.value)}
                          >
                            {Object.entries(TABLE_TYPE).map(([value,item])=><option key={value} value={value}>
                          {item.label}
                        </option>)}
                          </select>
                        </Field>}
                        {canCreate && ["LIBRE","HORS_SERVICE"].includes(table.statut) && !v && <button
                          className={`${secondaryButton} w-full justify-center text-xs`}
                          disabled={busyId===table.id||!!next}
                          onClick={()=>changeStatus(table,table.statut==="LIBRE"?"HORS_SERVICE":"LIBRE")}
                        >
                          {table.statut==="LIBRE"?"Mettre hors service":"Remettre en service"}
                        </button>}
                        {v && <button
                          className={`${secondaryButton} w-full justify-center text-xs`}
                          onClick={()=>openVisit(table)}
                        >Suivre</button>}
                        {newOrderPath && reserved && !v && !present && table.statut!=="HORS_SERVICE" && <Link to="../reservations" className={secondaryButton}><CalendarDays size={15} /> Accueil des réservations</Link>}
                        {newOrderPath && !error && (table.commandePossible && (!reserved || v?.reservationId)) && (
                          <Link
                            to={`${newOrderPath}?tableId=${table.id}${v?.reservationId?`&reservationId=${v.reservationId}`:""}`}
                            className={`${secondaryButton} w-full justify-center text-xs`}
                          >
                            <ShoppingBag size={15} /> Commander sur cette table
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
            </div>}
            </DataExplorer>}
          <div className="border-t border-platelio-border px-5 py-4 text-sm text-platelio-muted">{rows.length} sur {data.length} table(s)</div>
        </>}
      </Panel>
      {visit && <TableVisitModal
        table={data?.find(t=>t.id===visit.tableId)}
        visitId={visit.visitId}
        role={canCreate?"RESPONSABLE":"SERVEUR"}
        stale={!!error}
        newOrderPath={newOrderPath}
        onClose={()=>setVisit(null)}
        onChanged={refreshAll}
        onDepart={table=>{
        setMutationError("");
        setDepart(table);
      }}
      />}
      {depart && <ConfirmDialog
        title="Libérer la table"
        description="Le système confirme qu’aucun montant ne reste dû. Confirmez uniquement si le client a quitté la table."
        label="Confirmer le départ"
        busy={!!busyId}
        error={mutationError}
        onClose={()=>setDepart(null)}
        onConfirm={confirmDepart}
      />}
      {canCreate && form && <TableForm onClose={() => setForm(false)} onSaved={saved} />}
    </div>
  );
}
