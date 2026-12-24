import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { saveProduct } from "../api/catalogueApi";
import { ErrorNotice, Field, Modal } from "./AdminUI";
import { errorMessage } from "../utils";
import { typeLabel } from "../catalogueUtils";
import { inputStyle, primaryButton, secondaryButton } from "../styles";

export default function ProductForm({ product, categories, onClose, onSaved }) {
  const [form, setForm] = useState(() => ({
    nom: product?.nom ?? "",
    description: product?.description ?? "",
    prixUnitaire: String(product?.prixUnitaire ?? ""),
    categorieId: String(product?.categorieId ?? ""),
    tempsPreparationEstimeMin: String(product?.tempsPreparationEstimeMin ?? 0),
    disponibleManuellement: product?.disponibleManuellement ?? true,
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const category = categories.find(
    (item) => String(item.id) === form.categorieId,
  );

  function change(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (!form.nom.trim() || !category || !form.prixUnitaire.trim()) {
      setError("Renseignez le nom, le prix et la catégorie.");
      return;
    }
    const price = Number(form.prixUnitaire);
    const minutes = Number(form.tempsPreparationEstimeMin);
    if (
      !/^\d+(?:\.\d{1,2})?$/.test(form.prixUnitaire) ||
      price < 0 ||
      price > 99999999.99 ||
      !form.tempsPreparationEstimeMin.trim() ||
      !Number.isInteger(minutes) ||
      minutes < 0 ||
      minutes > 1440
    ) {
      setError(
        "Vérifiez le prix (2 décimales) et le temps de préparation (0 à 1440 minutes).",
      );
      return;
    }
    setBusy(true);
    try {
      const result = await saveProduct(product?.id ?? null, {
        nom: form.nom.trim(),
        description: form.description.trim(),
        prixUnitaire: price,
        categorieId: category.id,
        tempsPreparationEstimeMin: minutes,
        disponibleManuellement: form.disponibleManuellement,
      });
      onSaved(result, !product);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={product ? "Modifier le produit" : "Nouveau produit"}
      onClose={onClose}
      busy={busy}
      wide
    >
      <form onSubmit={submit} className="space-y-4 p-4 sm:space-y-5 sm:p-6">
        <ErrorNotice message={error} />
        <Field label="Nom du produit">
          <input
            className={inputStyle}
            value={form.nom}
            onChange={(e) => change("nom", e.target.value)}
            required
            maxLength={120}
            placeholder="Ex. Tajine de poulet"
            disabled={busy}
          />
        </Field>
        <Field label="Catégorie">
          <select
            className={inputStyle}
            required
            value={form.categorieId}
            onChange={(e) => change("categorieId", e.target.value)}
            disabled={busy}
          >
            <option value="">Choisir une catégorie</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nom} — {typeLabel(item.type)}
                {item.actif ? "" : " (inactive)"}
              </option>
            ))}
          </select>
        </Field>
        {category && !category.actif && (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
            Ce produit restera masqué dans le catalogue public tant que sa
            catégorie est inactive.
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          <Field label="Prix unitaire (MAD)">
            <input
              className={inputStyle}
              type="number"
              inputMode="decimal"
              min="0"
              max="99999999.99"
              step="0.01"
              required
              value={form.prixUnitaire}
              onChange={(e) => change("prixUnitaire", e.target.value)}
              disabled={busy}
              placeholder="0.00"
            />
          </Field>
          <Field label="Préparation (min)">
            <input
              className={inputStyle}
              type="number"
              min="0"
              max="1440"
              step="1"
              required
              value={form.tempsPreparationEstimeMin}
              onChange={(e) =>
                change("tempsPreparationEstimeMin", e.target.value)
              }
              disabled={busy}
            />
          </Field>
        </div>
        <Field label="Description">
          <textarea
            className={`${inputStyle} min-h-24 resize-y`}
            maxLength={4000}
            value={form.description}
            onChange={(e) => change("description", e.target.value)}
            disabled={busy}
            placeholder="Ingrédients, accompagnements…"
          />
        </Field>
        <label className="flex items-start gap-3 rounded-xl border border-platelio-panel p-4">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-platelio-primary"
            checked={form.disponibleManuellement}
            onChange={(e) => change("disponibleManuellement", e.target.checked)}
            disabled={busy}
          />
          <span>
            <span className="block text-sm font-semibold">
              Autoriser la vente
            </span>
            <span className="text-xs text-platelio-muted">
              Le produit sera disponible si sa catégorie est active.
            </span>
          </span>
        </label>
        {!product && (
          <p className="text-sm text-platelio-muted">
            Vous pourrez ajouter une photo après la création.
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-3 border-t border-platelio-border pt-4">
          <button
            type="button"
            onClick={onClose}
            className={secondaryButton}
            disabled={busy}
          >
            Annuler
          </button>
          <button
            type="submit"
            className={primaryButton}
            disabled={busy || !categories.length}
          >
            {busy ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Save size={18} />
            )}
            {product ? "Enregistrer" : "Créer le produit"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
