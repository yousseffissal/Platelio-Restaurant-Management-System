import { useCallback, useState } from "react";
import { Download, Filter, RefreshCw } from "lucide-react";
import { getAllEmployees, getJournal } from "../api/adminApi";
import useRequest from "../hooks/useRequest";
import {
  ErrorNotice,
  Field,
  Loading,
  PageHeading,
  Pagination,
  Panel,
} from "../components/AdminUI";
import { TextSearch } from "../../shared/DataExplorer";
import { allPages, downloadCsv } from "../../shared/dataTools";
import ActivityTable from "../components/ActivityTable";
import { actionLabel, employeeName, formatDate, localDate, shiftDate } from "../utils";
import { inputStyle, secondaryButton } from "../styles";

const initialFilters = () => ({
  q: "",
  employeId: "",
  categorie: "",
  debut: localDate(shiftDate(new Date(), -30)),
  fin: localDate(),
});

export default function Journal() {
  const [filters, setFilters] = useState(initialFilters);
  const [applied, setApplied] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [filterError, setFilterError] = useState("");
  const loadEmployees = useCallback((signal) => getAllEmployees(signal), []);
  const employees = useRequest(loadEmployees);
  const names = Object.fromEntries(
    (employees.data || []).map((employee) => [
      employee.id,
      employeeName(employee),
    ]),
  );
  const fetchPage = useCallback((page, taille, signal) => getJournal({
    page, taille, debut: applied.debut, fin: applied.fin,
    ...(applied.employeId ? {employeId: applied.employeId} : {}),
    ...(applied.categorie ? {categorie: applied.categorie} : {}),
    ...(applied.q?.trim() ? {q: applied.q.trim()} : {}),
  }, signal), [applied]);
  const load = useCallback(signal => fetchPage(page, size, signal), [fetchPage,page,size]);
  const { data, loading, error, refresh } = useRequest(load);
  const change = (key, value) =>
    setFilters((old) => ({ ...old, [key]: value }));

  function search(event) {
    event.preventDefault();
    if (filters.fin < filters.debut) {
      setFilterError("La période est invalide.");
      return;
    }
    setFilterError("");
    setPage(1);
    setApplied({ ...filters });
  }

  async function exportJournal() {
    if (exporting) return;
    setExporting(true);setExportError("");
    try {
      const rows = await allPages((p,signal)=>fetchPage(p,100,signal));
      downloadCsv("journal-"+applied.debut+"-"+applied.fin,rows,[
        {label:"Date et heure",value:a=>formatDate(a.dateAction,true)},{label:"Auteur",value:a=>names[a.employeId]??a.employeId},{label:"Action",value:a=>actionLabel(a.typeAction)},{label:"Détails",key:"details"}]);
    } catch (e) {setExportError(e.response?.data?.message||e.message);} finally {setExporting(false);}
  }
  return (
    <div className="space-y-6">
      <PageHeading
        title="Journal des opérations"
        description="Consultez les actions effectuées dans le système."
      >
        <button
          type="button"
          className={secondaryButton}
          onClick={refresh}
          disabled={loading}
        >
          <RefreshCw size={17} /> Actualiser
        </button>
      </PageHeading>
      <ErrorNotice message={exportError} />
      <ErrorNotice message={employees.error} retry={employees.refresh} />
      <Panel>
        <form
          onSubmit={search}
          className="grid items-end gap-4 border-b border-platelio-border p-5 sm:grid-cols-2 xl:grid-cols-[1.3fr_1.2fr_1fr_1fr_auto]"
        >
          <div className="sm:col-span-2 xl:col-span-5">
            <TextSearch
              value={filters.q}
              onChange={v=>change("q",v)}
              placeholder="Auteur, action, date, détails…"
            />
          </div>
          <Field label="Auteur de l’action">
            <select
              className={inputStyle}
              value={filters.employeId}
              disabled={employees.loading || Boolean(employees.error)}
              onChange={(e) => change("employeId", e.target.value)}
            >
              <option value="">Tous les auteurs</option>
              {(employees.data || []).map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employeeName(employee)} — {employee.matricule}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Catégorie">
            <select
              className={inputStyle}
              value={filters.categorie}
              onChange={(e) => change("categorie", e.target.value)}
            >
              <option value="">Toutes les activités</option>
              <option value="AUTHENTIFICATION">Authentification</option>
              <option value="PERSONNEL">Personnel</option>
              <option value="PLANNING">Planning</option>
              <option value="CATALOGUE">Catalogue</option>
              <option value="CAISSE">Caisse et encaissements</option>
              <option value="STOCK">Stock et charges</option>
            </select>
          </Field>
          <Field label="Du">
            <input
              className={inputStyle}
              type="date"
              required
              value={filters.debut}
              onChange={(e) => change("debut", e.target.value)}
            />
          </Field>
          <Field label="Au">
            <input
              className={inputStyle}
              type="date"
              required
              value={filters.fin}
              onChange={(e) => change("fin", e.target.value)}
            />
          </Field>
          <button type="submit" className={secondaryButton}>
            <Filter size={17} /> Appliquer
          </button>
          {filterError && (
            <div className="sm:col-span-2 xl:col-span-5">
              <ErrorNotice message={filterError} />
            </div>
          )}
        </form>
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b border-platelio-border px-5 py-3"
        >
          <p className="text-sm font-semibold">
            {data ? `${data.total} opération(s)` : "Opérations"}
          </p>
          <button
            type="button"
            className={secondaryButton}
            disabled={exporting || !data?.total}
            onClick={exportJournal}
          ><Download size={16} /> {exporting?"Export…":"CSV"}</button>
          <label className="flex items-center gap-2 text-xs font-medium text-platelio-muted">
            Par page
            <select
              className="rounded-lg border border-platelio-input bg-white px-3 py-2 text-sm text-platelio-dark"
              value={size}
              onChange={(e) => {
                setSize(Number(e.target.value));
                setPage(1);
              }}
            >
              {[10, 20, 50, 100].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>
        {loading ? (
          <Loading />
        ) : error ? (
          <div className="p-5">
            <ErrorNotice message={error} retry={refresh} />
          </div>
        ) : (
          data && (
            <>
              <ActivityTable actions={data.elements} names={names} />
              <Pagination data={data} onPage={setPage} />
            </>
          )
        )}
      </Panel>
    </div>
  );
}
