import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import Modal from "../../../components/Modal";
import { ErrorNotice, Field, Loading } from "../../admin/components/AdminUI";
import { inputStyle, primaryButton, secondaryButton } from "../../admin/styles";
import { formatPrice } from "../../../client/cart";
import {
  extractIngredients,
  extractProductPrice,
  getPublicProductDetail,
} from "../api/serveurCatalogueApi";

export default function PersonnaliserPlatModal({
  product,
  initialLine = null,
  onClose,
  onConfirm,
}) {
  const [quantite, setQuantite] = useState(initialLine?.quantite ?? 1);
  const [excluded, setExcluded] = useState(() => new Set(initialLine?.ingredientsExclus ?? []));
  const [instructions, setInstructions] = useState(initialLine?.instructionsParticulieres ?? "");
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pricing, setPricing] = useState(product);
  const unitPrice = extractProductPrice(pricing, quantite);

  useEffect(() => {
    const controller = new AbortController();
    getPublicProductDetail(product.id, controller.signal)
      .then((detail) => {
        if (controller.signal.aborted) return;
        setIngredients(extractIngredients(detail));
        setPricing(detail);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setIngredients(extractIngredients(product));
          setError("Impossible d’actualiser la composition. Vérifiez les ingrédients avant de confirmer.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [product]);

  function toggleIngredient(id) {
    setExcluded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    const qty = Math.max(1, Math.min(99, Number(quantite) || 1));
    const trimmed = instructions.trim();
    if (trimmed.length > 255) {
      setError("Les instructions ne doivent pas dépasser 255 caractères.");
      return;
    }
    const excludedIds = [...excluded].filter(id => ingredients.some(i => i.id === id && i.retirable)).sort((a, b) => a - b);
    if (excludedIds.length !== excluded.size) {
      setError("La recette a changé. Certains ingrédients ne peuvent plus être retirés. Vérifiez la composition avant de confirmer à nouveau.");
      setExcluded(new Set(excludedIds));
      return;
    }
    const excludedLabels = ingredients
      .filter((ing) => excluded.has(ing.id))
      .map((ing) => ing.nom);
    onConfirm({
      produitId: product.id,
      nom: product.nom,
      prixUnitaire: unitPrice,
      quantite: qty,
      ingredientsExclus: excludedIds,
      ingredientsExclusNoms: excludedLabels,
      instructionsParticulieres: trimmed,
    });
  }

  return (
    <Modal title={product.nom} appearance="admin" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4 p-4 sm:p-6">
        <ErrorNotice message={error} />
        <div
          className="flex items-center justify-between rounded-xl bg-platelio-subtle px-4 py-3 text-sm"
        >
          <span className="font-medium text-platelio-muted">Prix unitaire</span>
          <span className="text-base font-extrabold text-platelio-primary">
            {formatPrice(unitPrice)}
          </span>
        </div>
        <Field label="Quantité">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Diminuer la quantité"
              className={secondaryButton}
              onClick={() => setQuantite((q) => Math.max(1, q - 1))}
            >
              <Minus size={16} />
            </button>
            <input
              className={`${inputStyle} w-24 text-center font-bold`}
              type="number"
              min="1"
              max="99"
              value={quantite}
              onChange={(e) => setQuantite(Math.max(1, Math.min(99, Number(e.target.value) || 1)))}
            />
            <button
              type="button"
              aria-label="Augmenter la quantité"
              className={secondaryButton}
              onClick={() => setQuantite((q) => Math.min(99, q + 1))}
            >
              <Plus size={16} />
            </button>
          </div>
        </Field>
        <Field label="Ingrédients à retirer (optionnel)">
          {loading ? (
            <Loading />
          ) : ingredients.length === 0 ? (
            <p className="px-3 py-2.5 text-center text-xs text-platelio-muted">
              Aucun ingrédient personnalisable pour ce plat. Utilisez les instructions cuisine ci-dessous.
            </p>
          ) : (
            <div
              className="grid max-h-48 gap-2 overflow-y-auto rounded-xl border border-platelio-panel p-3 sm:grid-cols-2"
            >
              {ingredients.map((ing) => {
                const checked = ing.retirable && excluded.has(ing.id);
                return (
                  <label
                    key={ing.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                      checked
                        ? "border-platelio-primary bg-platelio-accent-soft text-platelio-primary"
                        : "border-platelio-border hover:bg-platelio-subtle"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!ing.retirable}
                      onChange={() => toggleIngredient(ing.id)}
                      className="accent-platelio-primary"
                    />
                    <span className={checked ? "font-semibold line-through" : ""}>
                      {ing.retirable ? "Sans " : ""}
                      {ing.nom}
                      {!ing.retirable && " (indispensable)"}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </Field>
        <Field label={`Instructions cuisine (${instructions.length}/255)`}>
          <textarea
            className={inputStyle}
            rows={3}
            maxLength={255}
            placeholder="Ex. : cuisson à point, allergie aux fruits à coque, sauce à part…"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
          />
        </Field>
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t border-platelio-border pt-4"
        >
          <span className="text-sm font-bold text-platelio-dark">
            Sous-total : <span className="text-platelio-primary">
              {formatPrice(unitPrice * quantite)}
            </span>
          </span>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={secondaryButton} onClick={onClose}>
              Annuler
            </button>
            <button type="submit" className={primaryButton} disabled={loading}>
              {initialLine ? "Mettre à jour" : "Ajouter au ticket"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
