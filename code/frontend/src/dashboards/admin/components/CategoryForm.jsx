import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { saveCategory } from "../api/catalogueApi";
import { typeLabel } from "../catalogueUtils";
import { errorMessage } from "../utils";
import { ErrorNotice, Field, Modal } from "./AdminUI";
import { inputStyle, primaryButton, secondaryButton } from "../styles";

export default function CategoryForm({ category, types, onClose, onSaved }) {
  const [name, setName] = useState(category?.nom ?? "");
  const [type, setType] = useState(category?.type ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!name.trim() || !type) {
      setError("Le nom et le type sont obligatoires.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const result = await saveCategory(category?.id ?? null, {
        nom: name.trim(),
        type,
      });
      onSaved(result, !category);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={category ? "Modifier la catégorie" : "Nouvelle catégorie"}
      busy={busy}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4 p-4 sm:space-y-5 sm:p-6">
        <ErrorNotice message={error} />
        <Field label="Nom de la catégorie">
          <input
            className={inputStyle}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            required
            disabled={busy}
            placeholder="Ex. Pizzas, salades, jus…"
          />
        </Field>
        <Field label="Type de produit">
          <select
            className={inputStyle}
            value={type}
            onChange={(e) => setType(e.target.value)}
            required
            disabled={busy || Boolean(category)}
          >
            <option value="">Choisir un type</option>
            {[...new Set([...types, ...(category ? [category.type] : [])])].map(
              (item) => (
                <option value={item} key={item}>
                  {typeLabel(item)}
                </option>
              ),
            )}
          </select>
        </Field>
        <p className="rounded-xl bg-platelio-cream/40 p-3 text-xs leading-relaxed text-platelio-muted">
          Le type est utilisé par les modules métier et ne peut plus être changé
          après la création.
        </p>
        <div className="flex flex-wrap justify-end gap-3 border-t border-platelio-border pt-4">
          <button
            type="button"
            className={secondaryButton}
            disabled={busy}
            onClick={onClose}
          >
            Annuler
          </button>
          <button
            type="submit"
            className={primaryButton}
            disabled={busy || (!category && !types.length)}
          >
            {busy ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Save size={17} />
            )}
            {" "}
            {category ? "Enregistrer" : "Créer la catégorie"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
