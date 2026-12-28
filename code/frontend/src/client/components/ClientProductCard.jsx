import { Clock3, Plus, ArrowUpRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { estimatedArrival, bestOffer } from "../cart";
import { BadgePercent } from "lucide-react";
import { CLIENT_ROUTES as R } from "../../routers/router";
import { FoodImage } from "./ClientUI";
import { FavoriteButton, ProductRating } from "./ClientProductActions";
import ProductPrice from "./ProductPrice";
import DiscountSticker from "./DiscountSticker";
import useClientActions from "../hooks/useClientActions";

export default function ClientProductCard({ product }) {
  const { addProduct, loading } = useClientActions();
  const available = product.disponible === true;
  const offer = bestOffer(product);
  const image = (
    <FoodImage product={product} className="h-full min-h-[120px] w-full" />
  );
  return (
    <article
      className="group relative flex min-w-0 flex-col overflow-visible rounded-3xl border border-client-line bg-client-surface p-2 shadow-sm transition hover:-translate-y-0.5 hover:shadow-client max-xs:flex-row max-xs:gap-2"
    >
      <DiscountSticker product={product} />
      <div className="relative min-w-0 max-xs:w-[34%] max-xs:shrink-0">
        {available ? (
          <Link
            to={R.PRODUCT(product.id)}
            className="block h-full overflow-hidden rounded-2xl xs:aspect-[1.3]"
            aria-label={`Voir ${product.nom}`}
          >
            {image}
            <span
              className="absolute left-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/95 text-client-primary"
            >
              <ArrowUpRight size={17} />
            </span>
          </Link>
        ) : (
          <div className="h-full overflow-hidden rounded-2xl xs:aspect-[1.3]">
            {image}
          </div>
        )}
        {offer?.quantiteMin > 1 && (
          <span
            className="pointer-events-none absolute bottom-2 left-2 z-10
      inline-flex items-center justify-center gap-1.5
      rounded-full bg-client-yellow
      px-3 py-1.5
      text-[11px] font-extrabold text-client-ink
      shadow-md whitespace-nowrap
      max-xs:bottom-1 max-xs:left-1
      max-xs:px-1.5 max-xs:text-[7px]"
          >
            <BadgePercent size={11} className="max-xs:hidden" />
            Dès {offer.quantiteMin} unités
          </span>
        )}
        <FavoriteButton
          product={product}
          className="absolute bottom-2 right-2 max-xs:bottom-auto max-xs:top-2"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-2 xs:p-3">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-client-muted">
          <span
            className="max-w-full truncate rounded-full bg-client-soft px-2 py-1 font-bold text-client-primary"
          >
            {product.categorieNom || "À la carte"}
          </span>
          {product.estSpecial && (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-client-gold-soft px-2 py-1 font-bold text-client-ink"
            >
              <Sparkles size={12} /> Spécial
            </span>
          )}
          {product.tempsPreparationEstimeMin >= 0 && (
            <span
              className="inline-flex items-center gap-1 whitespace-nowrap"
              title="Préparation + livraison estimées"
            >
              <Clock3 size={13} />
              {estimatedArrival(product)} min
            </span>
          )}
        </div>
        {available ? (
          <Link
            to={R.PRODUCT(product.id)}
            className="break-words text-base font-extrabold leading-tight hover:text-client-primary sm:text-lg"
          >
            {product.nom}
          </Link>
        ) : (
          <h2 className="break-words text-base font-extrabold leading-tight sm:text-lg">
            {product.nom}
          </h2>
        )}
        {!available && (
          <span
            className="self-start rounded-full bg-client-soft px-2 py-1 text-xs font-bold text-client-error"
          >
            Indisponible
          </span>
        )}
        {product.description && (
          <p className="line-clamp-2 break-words text-xs leading-relaxed text-client-muted sm:text-sm">
            {product.description}
          </p>
        )}
        <ProductRating product={product} compact />
        <div className="mt-auto flex flex-wrap items-center justify-between gap-1 pt-1">
          <ProductPrice
            product={product}
            advertised
            className="text-base sm:text-lg"
          />
          <button
            type="button"
            onClick={() => addProduct(product)}
            aria-label={`Ajouter ${product.nom} au panier`}
            disabled={loading || product.disponible !== true}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-client-orange text-white transition hover:bg-client-yellow focus-visible:outline focus-visible:outline-client-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={22} />
          </button>
        </div>
      </div>
    </article>
  );
}
