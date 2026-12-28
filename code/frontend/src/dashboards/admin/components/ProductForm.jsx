import { useState } from "react";
import { Loader2, Save, BadgePercent, Sparkles } from "lucide-react";
import { saveProduct } from "../api/catalogueApi";
import { ErrorNotice, Field, Modal } from "./AdminUI";
import { errorMessage } from "../utils";
import RecipeEditor from "./RecipeEditor";
import { recipeRows } from "../recipeUtils";
import { formatPrice, typeLabel } from "../catalogueUtils";
import { inputStyle, primaryButton, secondaryButton } from "../styles";

export default function ProductForm({ product, template, special = false, categories, onClose, onSaved }) {
  const source = product ?? template;
  const [form, setForm] = useState(() => ({
    nom: product?.nom ?? (template ? (template.nom + " — Spécial").slice(0, 120) : ""),
    description: source?.description ?? "",
    prixUnitaire: String(source?.prixUnitaire ?? ""),
    categorieId: String(source?.categorieId ?? ""),
    tempsPreparationEstimeMin: String(source?.tempsPreparationEstimeMin ?? 0),
    disponibleManuellement: product?.disponibleManuellement ?? true,
    estSpecial: product?.estSpecial ?? Boolean(template || special),
    remisePourcentage: String(product?.remiseConfiguree ?? 0),
    quantiteMinPromotion: String(product?.quantiteMinRemiseConfiguree ?? 1),
    recette: recipeRows(source?.recette),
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
    const remise = Number(form.remisePourcentage);
    const quantiteMin = remise > 0 ? Number(form.quantiteMinPromotion) : 1;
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
    if (!/^\d+$/.test(form.remisePourcentage) || !Number.isInteger(remise) || remise < 0 || remise > 100) {
      setError("La remise doit être un nombre entier entre 0 et 100.");
      return;
    }
    if (!Number.isInteger(quantiteMin) || quantiteMin < 1 || quantiteMin > 99) {
      setError("La quantité minimale de la remise doit être comprise entre 1 et 99.");
      return;
    }
    if (form.recette.some(l => !l.designation.trim() || !Number.isFinite(Number(l.quantite)) || Number(l.quantite) <= 0)) {
      setError("Renseignez la désignation et la quantité de chaque ingrédient.");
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
        estSpecial: form.estSpecial,
        remisePourcentage: remise,
        quantiteMinPromotion: quantiteMin,
        recette: form.recette.map(({ ingredientId, designation, quantite, unite, retirable }) => ({
          ingredientId, designation: designation.trim(), quantite: Number(quantite), unite, retirable: retirable === true,
        })),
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
      title={product ? "Modifier le produit" : template ? "Créer une variante spéciale" : "Nouveau produit"}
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
        <div className="grid gap-3 rounded-2xl border border-platelio-panel p-4">
          <div className="flex items-center gap-2 font-bold"><BadgePercent size={21} className="text-platelio-primary" /> Remise sur ce produit</div>
          <div className="grid items-end gap-3 sm:grid-cols-2">
            <Field label="Pourcentage (%)">
              <input
                type="number"
                className={inputStyle}
                min="0"
                max="100"
                step="1"
                required
                value={form.remisePourcentage}
                onChange={e => change("remisePourcentage", e.target.value)}
                disabled={busy}
              />
            </Field>
            <Field label="Quantité minimale">
              <input
                type="number"
                className={inputStyle}
                min="1"
                max="99"
                step="1"
                required
                value={form.quantiteMinPromotion}
                onChange={e => change("quantiteMinPromotion", e.target.value)}
                disabled={busy || Number(form.remisePourcentage) === 0}
              />
            </Field>
          </div>
          <div className="grid gap-2 rounded-xl bg-platelio-cream/60 p-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-platelio-muted">Prix normal / unité</p>
              <p className="mt-1 font-bold">{formatPrice(Number(form.prixUnitaire || 0))}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-platelio-muted">Prix / unité dès {Number(form.remisePourcentage) > 0 ? form.quantiteMinPromotion || "…" : 1} unité(s)</p>
              <p className="mt-1 font-bold text-platelio-primary">
                {formatPrice(Math.max(0, Math.round(Math.round(Number(form.prixUnitaire || 0) * 100) * (100 - Number(form.remisePourcentage || 0)) / 100) / 100))}
              </p>
            </div>
          </div>
          <p className="text-xs text-platelio-muted">1 = remise dès le premier article. À partir du seuil, toutes les unités du même produit bénéficient de la remise. 0 % désactive la promotion.</p>
          {product && product.promotions?.length > 1 && <p className="text-xs font-semibold text-platelio-primary">Plusieurs offres peuvent être actives : le client bénéficie de la meilleure remise éligible à sa quantité, sans cumul.</p>}
        </div>
        <label className="flex items-start gap-3 rounded-xl border border-platelio-panel p-4">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 accent-platelio-primary"
            checked={form.estSpecial}
            onChange={e => change("estSpecial", e.target.checked)}
            disabled={busy}
          />
          <span>
            <span className="flex items-center gap-2 text-sm font-bold"><Sparkles size={17} className="text-platelio-primary" /> Menu spécial</span>
            <span className="text-xs text-platelio-muted">Afficher ce plat dans la carte spéciale, en plus du menu normal.</span>
          </span>
        </label>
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
        <RecipeEditor rows={form.recette} onChange={rows => change("recette", rows)} disabled={busy} />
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
            Vous pourrez ajouter une photo après la création. Les images téléversées ne sont pas recopiées automatiquement.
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
