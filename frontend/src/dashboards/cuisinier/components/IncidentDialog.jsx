import { useState } from "react";
import { createIncident, setProductAvailability } from "../api/cuisineApi";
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
  const [masquer, setMasquer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (!description.trim()) { setError("Ajoutez une description."); return; }
    setBusy(true);
    setError("");
    try {
      await createIncident({ type, description: description.trim(), commandeId: ligne?.commandeId ?? null, ligneId: ligne?.id ?? null });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
      return;
    }
    let message = "L'incident a été signalé.";
    if (masquer && ligne?.produitId) {
      try {
        await setProductAvailability(ligne.produitId, false);
        message = `Incident signalé. « ${ligne.produit} » est désormais indisponible à la vente.`;
      } catch (err) {
        message = `Incident signalé, mais « ${ligne.produit} » n'a pas pu être rendu indisponible : ${errorMessage(err)}`;
      }
    }
    onSaved(message);
  }

  return (
    <CuisineModal title={ligne ? `Signaler un incident · ${ligne.produit}` : "Signaler un incident"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorNotice message={error} />
        <Field label="Type d'incident">
          <select className={inputStyle} value={type} onChange={(e) => setType(e.target.value)}>
            {Object.entries(INCIDENT_TYPES).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}
          </select>
        </Field>
        <Field label="Description">
          <textarea className={inputStyle} rows={3} maxLength={500} required placeholder={HINTS[type]} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        {type === "INGREDIENT_MANQUANT" && ligne?.produitId && (
          <label className="flex items-start gap-2.5 rounded-xl border border-[#ecdeda] bg-platelio-background/60 p-3 text-sm">
            <input type="checkbox" className="mt-0.5" checked={masquer} onChange={(e) => setMasquer(e.target.checked)} />
            <span>Rendre « <b>{ligne.produit}</b> » indisponible à la vente jusqu'au réapprovisionnement.</span>
          </label>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={secondaryButton} onClick={onClose}>Annuler</button>
          <button type="submit" className={primaryButton} disabled={busy}>{busy ? "Envoi…" : "Signaler"}</button>
        </div>
      </form>
    </CuisineModal>
  );
}
