import DataExplorer from "../../shared/DataExplorer";
import { matchesSearch } from "../../shared/dataTools";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, CheckCircle2, LayoutGrid, MapPin, Plus, RefreshCw, Search, Users, Wrench } from "lucide-react";
import { getTables, setTableStatus } from "../api/salleApi";
import useRequest from "../hooks/useRequest";
import { Empty, ErrorNotice, Field, Loading, PageHeading, Panel, SuccessNotice } from "../components/AdminUI";
import { CountCard, StatusPill } from "../components/SalleUI";
import TableForm from "../components/TableForm";
import { TABLE_STATUS } from "../salleUtils";
import { errorMessage } from "../utils";
import { inputStyle, primaryButton, secondaryButton } from "../styles";

export default function Tables() {
  const { data, error, loading, refresh } = useRequest(getTables);
  const [search, setSearch] = useState("");
  const [statut, setStatut] = useState("");
  const [form, setForm] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [mutationError, setMutationError] = useState("");
  const [success, setSuccess] = useState("");
  const rows = useMemo(() => (data ?? []).filter((table) => {
    return matchesSearch([table.numero,table.localisation,table.capacite,table.statut,TABLE_STATUS[table.statut]?.label],search) &&
      (!statut || table.statut === statut);
  }), [data, search, statut]);
  const count = (value) => data?.filter((table) => table.statut === value).length ?? 0;

  function saved(table) {
    setForm(false);
    setSuccess(`La table ${table.numero} a été créée.`);
    refresh();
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
      <PageHeading title="Plan de salle" description="Suivez l'état de chaque table et préparez le service.">
        <div className="flex flex-wrap gap-2">
          <Link to="../reservations" className={secondaryButton}><CalendarDays size={18} /> Réservations</Link>
          <button type="button" className={primaryButton} onClick={() => setForm(true)}><Plus size={19} /> Nouvelle table</button>
        </div>
      </PageHeading>
      <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
      <ErrorNotice message={mutationError} />

      {data && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <CountCard label="Tables" value={data.length} icon={LayoutGrid} tone="bg-platelio-cream text-platelio-primary" />
        <CountCard label="Libres" value={count("LIBRE")} icon={CheckCircle2} tone="bg-emerald-50 text-emerald-700" />
        <CountCard label="Occupées" value={count("OCCUPEE")} icon={Users} tone="bg-red-50 text-red-700" />
        <CountCard label="Hors service" value={count("HORS_SERVICE")} icon={Wrench} tone="bg-stone-100 text-stone-600" />
      </div>}

      <Panel>
        <div className="grid items-end gap-3 border-b border-platelio-border p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[minmax(210px,1.5fr)_1fr_auto]">
          <Field label="Recherche">
            <div className="relative">
              <Search size={17} className="pointer-events-none absolute left-3 top-3.5 text-platelio-muted-light" />
              <input className={`${inputStyle} pl-9`} type="search" aria-label="Rechercher une table" placeholder="Numéro, emplacement, capacité…" value={search} onChange={(e) => setSearch(e.target.value)} maxLength={50} />
            </div>
          </Field>
          <Field label="Statut">
            <select className={inputStyle} value={statut} onChange={(e) => setStatut(e.target.value)}>
              <option value="">Tous les statuts</option>
              {Object.entries(TABLE_STATUS).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}
            </select>
          </Field>
          <button type="button" className={secondaryButton} onClick={refresh}><RefreshCw size={17} className={loading ? "animate-spin" : ""} /> Actualiser</button>
        </div>
        {loading ? <Loading /> : error ? <div className="p-5"><ErrorNotice message={error} retry={refresh} /></div> : data && <>
          {!rows.length
            ? <Empty icon={LayoutGrid} title="Aucune table trouvée" description="Modifiez vos filtres ou créez une table." />
            : <DataExplorer rows={rows} key={search+statut} hideSearch defaultSize={12}>{visible => <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3 2xl:grid-cols-4">
                {visible.map((table) => <article key={table.id} className="rounded-2xl border border-platelio-panel bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-lg font-bold text-platelio-dark"><span className={`grid h-10 w-10 place-items-center rounded-xl ${TABLE_STATUS[table.statut]?.tone ?? "bg-platelio-subtle"}`}><LayoutGrid size={19} /></span> Table {table.numero}</h3>
                    <StatusPill status={table.statut} map={TABLE_STATUS} />
                  </div>
                  <div className="mt-3 space-y-1.5 text-sm text-platelio-dark/80">
                    <p className="flex items-center gap-2"><Users size={16} /> {table.capacite} places</p>
                    {table.localisation && <p className="flex items-center gap-2"><MapPin size={16} /> {table.localisation}</p>}
                  </div>
                  <select className={`${inputStyle} mt-4 bg-white`} aria-label={`Statut de la table ${table.numero}`} value={table.statut}
                    disabled={busyId === table.id} onChange={(e) => changeStatus(table, e.target.value)}>
                    {Object.entries(TABLE_STATUS).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}
                  </select>
                </article>)}
              </div>}</DataExplorer>}
          <div className="border-t border-platelio-border px-5 py-4 text-sm text-platelio-muted">{rows.length} sur {data.length} table(s)</div>
        </>}
      </Panel>
      {form && <TableForm onClose={() => setForm(false)} onSaved={saved} />}
    </div>
  );
}
