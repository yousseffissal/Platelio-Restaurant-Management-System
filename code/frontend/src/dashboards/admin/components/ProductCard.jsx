import { Clock3, ImagePlus, Pencil, Power, Sparkles, BadgePercent, CookingPot } from "lucide-react";
import { formatPrice, productAvailability, typeLabel } from "../catalogueUtils";
import ProductPhoto from "./ProductPhoto";

const actionStyle =
  "inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-platelio-panel px-2 py-2 text-xs font-semibold transition hover:bg-platelio-cream/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-platelio-primary";

export default function ProductCard({ product, onEdit, onPhoto, onToggle, onVariant }) {
  const status = productAvailability(product);
  return (
    <article
      className="flex min-w-0 flex-col overflow-hidden rounded-[24px] border border-platelio-panel bg-white p-2.5 shadow-admin transition-shadow hover:shadow-admin-hover"
    >
      <div className="relative overflow-hidden rounded-2xl">
        <ProductPhoto
          path={product.imageUrl}
          name={product.nom}
          className="aspect-[16/10] w-full"
        />
        <span
          className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold shadow-sm ${status.style}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {status.label}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 px-2.5 pb-2.5 pt-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-platelio-muted">
          <span className="rounded-full bg-platelio-cream/80 px-2 py-1 text-platelio-dark">
            {product.categorieNom || typeLabel(product.categorie)}
          </span>
          <span>· {typeLabel(product.categorie)}</span>
          {product.estSpecial && <span
            className="inline-flex items-center gap-1 rounded-full bg-platelio-cream px-2 py-1 font-bold text-platelio-primary"
          ><Sparkles size={13} /> Spécial</span>}
          {Number(product.remisePourcentage) > 0 && <span
            className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 font-bold text-amber-900"
          ><BadgePercent size={14} /> −{product.remisePourcentage}%{product.quantiteMinPromotion > 1 ? ` dès ${product.quantiteMinPromotion} unités` : ""}</span>}
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="min-w-0 break-words text-lg font-bold">
            {product.nom}
          </h2>
          <div className="flex flex-wrap items-baseline gap-2">
            {Number(product.remisePourcentage) > 0 && <del className="text-xs text-platelio-muted">
              {formatPrice(product.prixUnitaire)}
            </del>}
            <strong className="whitespace-nowrap text-lg text-platelio-primary">
              {formatPrice(product.prixEffectif ?? product.prixUnitaire)}
            </strong>
          </div>
        </div>
        {product.description && (
          <p
            className="line-clamp-2 break-words text-sm leading-relaxed text-platelio-muted"
            title={product.description}
          >
            {product.description}
          </p>
        )}
        <div
          className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs font-medium text-platelio-muted"
        >
          <span className="inline-flex items-center gap-1.5"><CookingPot size={15} /> {product.recette?.length ?? 0} ingrédient(s)</span>
          <span className="inline-flex items-center gap-1.5">
            <Clock3 size={15} />
            {product.tempsPreparationEstimeMin} min
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Power size={14} />
            Vente {product.disponibleManuellement ? "autorisée" : "désactivée"}
          </span>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-platelio-border pt-3">
          <button
            type="button"
            className={actionStyle}
            onClick={() => onEdit(product)}
            aria-label={`Modifier ${product.nom}`}
          >
            <Pencil size={14} /> Modifier
          </button>
          <button
            type="button"
            className={actionStyle}
            onClick={() => onVariant(product)}
            aria-label={`Créer une variante de ${product.nom}`}
          ><Sparkles size={15} /> Variante</button>
          <button
            type="button"
            className={actionStyle}
            onClick={() => onPhoto(product)}
            aria-label={`Gérer la photo de ${product.nom}`}
          >
            <ImagePlus size={15} /> Photo
          </button>
          <button
            type="button"
            className={`${actionStyle} ${product.disponibleManuellement ? "text-platelio-primary" : "text-emerald-700"}`}
            onClick={() => onToggle(product)}
            aria-label={`${product.disponibleManuellement ? "Désactiver" : "Activer"} la vente de ${product.nom}`}
          >
            <Power size={14} />
            {" "}
            {product.disponibleManuellement ? "Désactiver" : "Activer"}
          </button>
        </div>
      </div>
    </article>
  );
}
