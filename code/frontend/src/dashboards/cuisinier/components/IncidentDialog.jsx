import { useState } from "react";
import { createIncident } from "../api/cuisineApi";
import { INCIDENT_TYPES } from "../cuisineUtils";
import { CuisineModal } from "./CuisineUI";
import { ErrorNotice, Field, errorMessage, inputStyle, primaryButton, secondaryButton } from "./shared";

const HINTS = {
  INGREDIENT_MANQUANT: "Quel ingrédient manque ? (ex. : plus de saumon frais)",
  RETARD: "Raison et délai supplémentaire estimé (ex. : four saturé, +10 min)",
  ERREUR_PREPARATION: "Que s'est-il passé ?",
  PANNE_MATERIEL: "Quel matériel est en panne ?",
  AUTRE: "Décrivez l'incident",
};

/** Signalement d'un incident, lié ou non à un plat. onSaved(message) est appelé après l'envoi. */
export default function IncidentDialog({ ligne, initialType = "RETARD", onClose, onSaved }) {
  const [type, setType] = useState(initialType);
  const [description, setDescription] = useState("");
  const [commandeId, setCommandeId] = useState(ligne?.commandeId ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (!description.trim()) {
      setError("Ajoutez une description.");
      return;
    }
    if (!Number.isSafeInteger(Number(commandeId)) || Number(commandeId) <= 0) {
      setError("Indiquez une commande valide.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await createIncident({ type, description: description.trim(), commandeId: Number(commandeId) });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
      return;
    }
    const message = "L’incident a été signalé.";
    onSaved(message);
  }

  return (
    <CuisineModal
      title={ligne ? `Signaler un incident · ${ligne.produit}` : "Signaler un incident"}
      onClose={onClose}
      busy={busy}
    >
      <form onSubmit={submit} className="space-y-4">
        <ErrorNotice message={error} />
        <Field label="Type d'incident">
          <select className={inputStyle} value={type} onChange={(e) => setType(e.target.value)}>
            {Object.entries(INCIDENT_TYPES).map(([value, item]) => <option key={value} value={value}>
              {item.label}
            </option>)}
          </select>
        </Field>
        {!ligne && <Field label="Identifiant de commande">
          <input
            type="number"
            min="1"
            required
            className={inputStyle}
            value={commandeId}
            onChange={(e) => setCommandeId(e.target.value)}
          />
        </Field>}
        <Field label="Description">
          <textarea
            className={inputStyle}
            rows={3}
            maxLength={500}
            required
            placeholder={HINTS[type]}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={secondaryButton} onClick={onClose} disabled={busy}>Annuler</button>
          <button type="submit" className={primaryButton} disabled={busy}>
            {busy ? "Envoi…" : "Signaler"}
          </button>
        </div>
      </form>
    </CuisineModal>
  );
}
