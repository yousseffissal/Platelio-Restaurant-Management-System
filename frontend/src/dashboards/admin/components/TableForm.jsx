import { useState } from "react";
import { createTable } from "../api/salleApi";
import { ErrorNotice, Field } from "./AdminUI";
import { SalleModal } from "./SalleUI";
import { errorMessage } from "../utils";
import { inputStyle, primaryButton, secondaryButton } from "../styles";

export default function TableForm({ onClose, onSaved }) {
  const [values, setValues] = useState({ numero: "", capacite: 4, localisation: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const table = await createTable({
        numero: Number(values.numero),
        capacite: Number(values.capacite),
        localisation: values.localisation.trim() || null,
      });
      onSaved(table);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SalleModal title="Nouvelle table" onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorNotice message={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Numéro"><input className={inputStyle} type="number" min="1" required value={values.numero} onChange={set("numero")} /></Field>
          <Field label="Capacité (places)"><input className={inputStyle} type="number" min="1" max="50" required value={values.capacite} onChange={set("capacite")} /></Field>
        </div>
        <Field label="Emplacement"><input className={inputStyle} placeholder="Terrasse, salle, étage…" maxLength={50} value={values.localisation} onChange={set("localisation")} /></Field>
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button type="button" className={secondaryButton} disabled={busy} onClick={onClose}>Annuler</button>
          <button type="submit" className={primaryButton} disabled={busy}>{busy ? "Création…" : "Créer la table"}</button>
        </div>
      </form>
    </SalleModal>
  );
}
