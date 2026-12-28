import { Heart, Star, LoaderCircle } from "lucide-react";
import { useSelector } from "react-redux";
import {
  selectIsFavorite,
  selectRating,
  selectFavoritePending,
  selectRatingPending,
  selectRatingSummary,
} from "../../store/clientPreferencesSlice";
import useClientActions from "../hooks/useClientActions";

export function FavoriteButton({ product, className = "" }) {
  const selected = useSelector((state) => selectIsFavorite(state, product.id));
  const pending = useSelector((state) => selectFavoritePending(state, product.id));
  const { loading, preferencesLoading, favoriteProduct } = useClientActions();
  return (
    <button
      type="button"
      disabled={loading || preferencesLoading || pending || (!product.disponible && !selected)}
      aria-pressed={selected}
      aria-busy={pending}
      aria-label={
        selected
          ? `Retirer ${product.nom} des favoris`
          : `Ajouter ${product.nom} aux favoris`
      }
      onClick={() => favoriteProduct(product)}
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border border-client-line bg-client-surface text-client-primary shadow-sm transition hover:scale-105 hover:bg-client-soft focus-visible:outline focus-visible:outline-client-primary disabled:opacity-50 ${className}`}
    >
      {pending ? (
        <LoaderCircle size={19} className="animate-spin" />
      ) : (
        <Heart size={19} className={selected ? "fill-client-primary" : ""} />
      )}
    </button>
  );
}

const formatRating = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});

// La moyenne publique est distincte de la note personnelle du client.
export function ProductRating({ product, compact = false }) {
  const personalRating = useSelector((state) => selectRating(state, product.id));
  const savedSummary = useSelector((state) => selectRatingSummary(state, product.id));
  const pending = useSelector((state) => selectRatingPending(state, product.id));
  const { rate, loading, preferencesLoading } = useClientActions();
  const disabled = loading || preferencesLoading || pending || !product.disponible;

  // Privilégie la réponse du dernier vote si le catalogue n'a pas encore été rechargé.
  const summary = savedSummary && savedSummary.ratingsReadAt >= (product.ratingsReadAt || 0)
    ? savedSummary
    : product;
  const count = Number(summary.nombreEvaluations) || 0;
  const average = Number(summary.noteMoyenne) || 0;

  return (
    <div
      className={compact ? "min-w-0" : "w-full rounded-2xl border border-client-line bg-client-soft/30 p-3 sm:p-4"}
    >
      {!compact && <h2 className="mb-2 font-extrabold">Évaluations</h2>}
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1" aria-live="polite">
        <Star
          size={compact ? 17 : 22}
          className="shrink-0 fill-client-yellow text-client-warning"
          aria-hidden="true"
        />
        {count > 0 ? (
          <>
            <strong className={compact ? "text-sm" : "text-lg"}>
              {formatRating.format(average)}/5
            </strong>
            <span className="text-xs text-client-muted">
              ({count} avis)
            </span>
          </>
        ) : (
          <span className="text-xs font-medium text-client-muted">Pas encore de note</span>
        )}
      </div>
      {!compact && (
        <div className="mt-3 border-t border-client-line pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold">Votre note</span>
            {personalRating > 0 && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => rate(product.id, 0)}
                className="text-xs font-semibold text-client-primary underline underline-offset-2 disabled:opacity-50"
              >
                Retirer ma note
              </button>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1" role="group" aria-label="Votre note">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                disabled={disabled}
                aria-label={`Noter ${product.nom} ${value} sur 5`}
                aria-pressed={personalRating === value}
                onClick={() => rate(product.id, value)}
                className="grid h-10 w-10 place-items-center rounded-lg transition hover:bg-client-soft focus-visible:outline focus-visible:outline-client-primary disabled:opacity-50"
              >
                <Star
                  size={25}
                  className={value <= personalRating ? "fill-client-yellow text-client-warning" : "text-client-warning/60"}
                />
              </button>
            ))}
            {pending && <LoaderCircle
              size={17}
              className="animate-spin text-client-primary"
              aria-label="Enregistrement"
            />}
          </div>
          <p className="mt-1 text-xs text-client-muted" aria-live="polite">
            {personalRating ? `Votre note : ${personalRating}/5` : "Choisissez de 1 à 5 étoiles."}
          </p>
        </div>
      )}
    </div>
  );
}
