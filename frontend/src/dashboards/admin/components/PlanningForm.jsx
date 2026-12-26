import { useState } from "react";
import { Loader2 } from "lucide-react";
import { createPlanning, updatePlanning } from "../api/adminApi";
import { employeeName, errorMessage, localDate, roleLabel } from "../utils";
import { inputStyle, primaryButton, secondaryButton } from "../styles";
import { ErrorNotice, Field, Modal } from "./AdminUI";

export default function PlanningForm({
  item,
  employees,
  defaultDate,
  defaultEmployee,
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState({
    employeId: String(item?.employeId || defaultEmployee || ""),
    date: item?.date || defaultDate || localDate(),
    heureDebut: item?.heureDebut?.slice(0, 5) || "08:00",
    heureFin: item?.heureFin?.slice(0, 5) || "12:00",
    poste: item?.poste || "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const active = employees.filter((employee) => employee.actif);
  const unavailableSelection =
    form.employeId &&
    !active.some((employee) => String(employee.id) === form.employeId);
  const change = (key, value) => setForm((old) => ({ ...old, [key]: value }));

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (!form.employeId || unavailableSelection) {
      setError("Sélectionnez un employé actif.");
      return;
    }
    if (form.heureFin <= form.heureDebut) {
      setError("L’heure de fin doit être postérieure à l’heure de début.");
      return;
    }
    if (!form.poste.trim()) {
      setError("Le poste est obligatoire.");
      return;
    }
    setBusy(true);
    try {
      const payload = {
        ...form,
        employeId: Number(form.employeId),
        poste: form.poste.trim(),
      };
      if (item) await updatePlanning(item.id, payload);
      else await createPlanning(payload);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      title={item ? "Modifier l’affectation" : "Nouvelle affectation"}
      onClose={onClose}
      busy={busy}
    >
      <form className="space-y-4 p-6" onSubmit={submit}>
        <ErrorNotice message={error} />
        <Field label="Employé">
          <select
            className={inputStyle}
            required
            value={form.employeId}
            onChange={(e) => change("employeId", e.target.value)}
          >
            <option value="">Sélectionner un employé actif</option>
            {unavailableSelection && (
              <option value={form.employeId} disabled>
                Employé #{form.employeId} (inactif)
              </option>
            )}
            {active.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employeeName(employee)} — {roleLabel(employee.role)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date">
          <input
            className={inputStyle}
            type="date"
            required
            value={form.date}
            onChange={(e) => change("date", e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Heure de début">
            <input
              className={inputStyle}
              type="time"
              required
              value={form.heureDebut}
              onChange={(e) => change("heureDebut", e.target.value)}
            />
          </Field>
          <Field label="Heure de fin">
            <input
              className={inputStyle}
              type="time"
              required
              value={form.heureFin}
              onChange={(e) => change("heureFin", e.target.value)}
            />
          </Field>
        </div>
        <Field label="Poste">
          <input
            className={inputStyle}
            required
            maxLength={60}
            value={form.poste}
            onChange={(e) => change("poste", e.target.value)}
            placeholder="Ex. Service matin"
          />
        </Field>
        <div className="flex justify-end gap-3 border-t border-platelio-border pt-5">
          <button
            type="button"
            className={secondaryButton}
            disabled={busy}
            onClick={onClose}
          >
            Annuler
          </button>
          <button type="submit" className={primaryButton} disabled={busy}>
            {busy && <Loader2 size={17} className="animate-spin" />}
            {item ? "Enregistrer" : "Créer l’affectation"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
