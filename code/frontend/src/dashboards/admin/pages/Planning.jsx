// Présente et organise les affectations du personnel.
import { useCallback, useState } from "react";
import { Filter, Plus } from "lucide-react";
import { deletePlanning, getAllEmployees, getPlanning } from "../api/adminApi";
import useRequest from "../hooks/useRequest";
import {
  ErrorNotice,
  Field,
  Loading,
  PageHeading,
  Panel,
  SuccessNotice,
} from "../components/AdminUI";
import ConfirmDialog from "../components/ConfirmDialog";
import PlanningForm from "../components/PlanningForm";
import WeekCalendar from "../components/WeekCalendar";
import ScheduleTable from "../components/ScheduleTable";
import { currentWeek, employeeName, errorMessage, formatDate, roleLabel } from "../utils";
import { inputStyle, primaryButton, secondaryButton } from "../styles";

const initialFilters = () => ({ ...currentWeek(), employeId: "" });

export default function Planning() {
  const [filters, setFilters] = useState(initialFilters);
  const [applied, setApplied] = useState(initialFilters);
  const [filterError, setFilterError] = useState("");
  const [version,setVersion]=useState(0);
  const [form, setForm] = useState(null);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [mutationError, setMutationError] = useState("");
  const [success, setSuccess] = useState("");
  const loadEmployees = useCallback((signal) => getAllEmployees(signal), []);
  const employees = useRequest(loadEmployees);
  const names = Object.fromEntries(
    (employees.data || []).map((employee) => [
      employee.id,
      employeeName(employee),
    ]),
  );
  const load = useCallback(
    (signal) =>
      getPlanning(
        {
          debut: applied.debut,
          fin: applied.fin,
          ...(applied.employeId ? { employeId: applied.employeId } : {}),
        },
        signal,
      ),
    [applied],
  );
  const planning = useRequest(load);
  const change = (key, value) =>
    setFilters((old) => ({ ...old, [key]: value }));

  function search(event) {
    event.preventDefault();
    if (filters.fin < filters.debut) {
      setFilterError("La période est invalide.");
      return;
    }
    setFilterError("");
    setApplied({ ...filters });
  }

  function saved() {
    setSuccess(
      form?.item
        ? "L’affectation a été modifiée."
        : "L’affectation a été créée.",
    );
    setForm(null);
    planning.refresh();setVersion(v=>v+1);
  }

  async function remove() {
    if (busy || !selected) return;
    setBusy(true);
    setMutationError("");
    try {
      await deletePlanning(selected.id);
      setSelected(null);
      setSuccess("L’affectation a été supprimée.");
      planning.refresh();setVersion(v=>v+1);
    } catch (err) {
      setMutationError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading
        title="Planning"
        description="Organisez les horaires et les affectations de votre équipe."
      >
        <button
          type="button"
          className={primaryButton}
          disabled={!employees.data}
          onClick={() => setForm({ item: null })}
        >
          <Plus size={19} /> Nouvelle affectation
        </button>
      </PageHeading>
      <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
      <ErrorNotice message={employees.error} retry={employees.refresh} />
      <WeekCalendar employees={employees.data} version={version} onEdit={item=>setForm({item})} />
      <Panel>
        <form
          onSubmit={search}
          className="grid items-end gap-4 border-b border-platelio-border p-5 sm:grid-cols-2 xl:grid-cols-[1.3fr_1fr_1fr_auto]"
        >
          <Field label="Employé">
            <select
              className={inputStyle}
              value={filters.employeId}
              disabled={employees.loading || Boolean(employees.error)}
              onChange={(e) => change("employeId", e.target.value)}
            >
              <option value="">Tous les employés</option>
              {(employees.data || []).map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employeeName(employee)} — {roleLabel(employee.role)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Du">
            <input
              type="date"
              required
              className={inputStyle}
              value={filters.debut}
              onChange={(e) => change("debut", e.target.value)}
            />
          </Field>
          <Field label="Au">
            <input
              type="date"
              required
              className={inputStyle}
              value={filters.fin}
              onChange={(e) => change("fin", e.target.value)}
            />
          </Field>
          <button type="submit" className={secondaryButton}>
            <Filter size={17} /> Appliquer
          </button>
          {filterError && (
            <div className="sm:col-span-2 xl:col-span-4">
              <ErrorNotice message={filterError} />
            </div>
          )}
        </form>
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b border-platelio-border px-5 py-4"
        >
          <p className="font-semibold">
            {formatDate(applied.debut)} – {formatDate(applied.fin)}
          </p>
          {planning.data && (
            <span className="text-sm text-platelio-muted">
              {planning.data.length} affectation(s)
            </span>
          )}
        </div>
        {planning.loading ? (
          <Loading />
        ) : planning.error ? (
          <div className="p-5">
            <ErrorNotice state contained message={planning.error} retry={planning.refresh} />
          </div>
        ) : (
          planning.data && (
            <ScheduleTable
              assignments={planning.data}
              names={names}
              onEdit={employees.data ? (item) => setForm({ item }) : undefined}
              onDelete={(item) => {
                setMutationError("");
                setSelected(item);
              }}
            />
          )
        )}
      </Panel>
      {form && employees.data && (
        <PlanningForm
          item={form.item}
          employees={employees.data}
          defaultDate={applied.debut}
          defaultEmployee={applied.employeId}
          onClose={() => setForm(null)}
          onSaved={saved}
        />
      )}
      {selected && (
        <ConfirmDialog
          title="Supprimer l’affectation"
          description={`Supprimer l’affectation de ${names[selected.employeId] || `l’employé #${selected.employeId}`} du ${formatDate(selected.date)} ? Cette action est définitive.`}
          label="Supprimer"
          error={mutationError}
          busy={busy}
          onClose={() => setSelected(null)}
          onConfirm={remove}
        />
      )}
    </div>
  );
}
