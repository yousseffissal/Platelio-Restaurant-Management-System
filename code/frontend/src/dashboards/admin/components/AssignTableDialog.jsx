import { useEffect, useState } from "react";
import { assignTable, getAvailableTables } from "../api/salleApi";
import { ErrorNotice, Field, Loading } from "./AdminUI";
import { SalleModal } from "./SalleUI";
import { isReservable } from "../salleUtils";
import { errorMessage } from "../utils";
import { inputStyle, primaryButton, secondaryButton } from "../styles";

export default function AssignTableDialog({ reservation, tables, onClose, onAssigned }) {
  const [available, setAvailable] = useState(null);
  const [choice, setChoice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getAvailableTables(reservation.dateHeure, reservation.fin, reservation.nombrePersonnes)
      .then((list) => !cancelled && setAvailable(list))
      .catch((err) => { if (!cancelled) {
        setAvailable([]);
        setError(errorMessage(err));
      } });
    return () => { cancelled = true; };
  }, [reservation]);

  // Sa table actuelle compte déjà pour cette réservation : le serveur la signale occupée.
  const current = tables.find((t) => t.id === reservation.tableId && isReservable(t));
  const options = [...(current && !available?.some((t) => t.id === current.id) ? [current] : []), ...(available ?? [])];

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      onAssigned(await assignTable(reservation.id, choice ? Number(choice) : null));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SalleModal title="Attribuer une table" onClose={onClose} busy={busy}>
      {available === null ? <Loading /> : <form onSubmit={submit} className="space-y-4">
        <ErrorNotice message={error} />
        <p className="text-sm text-platelio-muted">Table pour {reservation.nombrePersonnes} personne(s) sur ce créneau de 2 heures.</p>
        <Field label="Table avec réservation">
          <select className={inputStyle} value={choice} onChange={(e) => setChoice(e.target.value)}>
            <option value="">Automatique (plus petite table réservable adaptée)</option>
            {options.map((t) => <option key={t.id} value={t.id}>
              Table {t.numero} · {t.capacite} places{t.localisation ? ` · ${t.localisation}` : ""}{t.id === reservation.tableId ? " (actuelle)" : ""}
            </option>)}
          </select>
        </Field>
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button type="button" className={secondaryButton} disabled={busy} onClick={onClose}>Annuler</button>
          <button type="submit" className={primaryButton} disabled={busy}>
            {busy ? "Attribution…" : "Attribuer"}
          </button>
        </div>
      </form>}
    </SalleModal>
  );
}
