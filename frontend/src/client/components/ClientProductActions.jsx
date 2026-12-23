import { Heart, Star } from "lucide-react";
import { useSelector } from "react-redux";
import {
  selectIsFavorite,
  selectRating,
} from "../../store/clientPreferencesSlice";
import useClientActions from "../hooks/useClientActions";

export function FavoriteButton({ product, className = "" }) {
  const selected = useSelector((state) => selectIsFavorite(state, product.id));
  const { loading, favoriteProduct } = useClientActions();
  return (
    <button
      type="button"
      disabled={loading}
      aria-pressed={selected}
      aria-label={
        selected
          ? `Retirer ${product.nom} des favoris`
          : `Ajouter ${product.nom} aux favoris`
      }
      onClick={() => favoriteProduct(product)}
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border border-client-line bg-client-surface text-client-primary shadow-sm transition hover:scale-105 hover:bg-client-soft focus-visible:outline focus-visible:outline-client-primary disabled:opacity-50 ${className}`}
    >
      <Heart size={19} className={selected ? "fill-client-primary" : ""} />
    </button>
  );
}

// La note affichée appartient uniquement au client connecté, pas aux autres utilisateurs.
export function ProductRating({ product, compact = false }) {
  const rating = useSelector((state) => selectRating(state, product.id));
  const { rate, loading } = useClientActions();
  return (
    <div
      className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 ${compact ? "" : "rounded-2xl border border-client-line p-3"}`}
      role="group"
      aria-label="Votre note"
    >
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            disabled={loading}
            aria-label={`Noter ${product.nom} ${value} sur 5`}
            aria-pressed={rating === value}
            onClick={() => rate(product.id, value)}
            className="grid h-7 w-7 place-items-center rounded focus-visible:outline focus-visible:outline-client-primary hover:scale-110 transition disabled:opacity-50"
          >
            <Star
              size={compact ? 15 : 18}
              className={
                value <= rating
                  ? "fill-client-yellow text-client-warning"
                  : "text-client-warning/60"
              }
            />
          </button>
        ))}
      </div>
      <span className="text-xs text-client-muted">
        {rating ? `Votre note : ${rating}/5` : "Votre note"}
      </span>
    </div>
  );
}
