// Affiche les produits favoris du client.
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ArrowRight, Heart, RefreshCw } from "lucide-react";
import {
  selectFavorites,
  selectPreferencesStatus,
  selectPreferencesError,
  selectPreferencesBusy,
  loadClientPreferences,
} from "../../store/clientPreferencesSlice";
import { CLIENT_ROUTES as R } from "../../routers/router";
import ClientProductCard from "../components/ClientProductCard";
import { EmptyState, ErrorState, LoadingState } from "../components/ClientUI";
import { page, heading, primary, productGrid, secondary } from "../clientStyles";

export default function ClientFavorites() {
  const favorites = useSelector(selectFavorites);
  const status = useSelector(selectPreferencesStatus);
  const error = useSelector(selectPreferencesError);
  const busy = useSelector(selectPreferencesBusy);
  const dispatch = useDispatch();
  const refresh = () => dispatch(loadClientPreferences({ force: true }));
  // Les disponibilités et remises peuvent avoir changé depuis la connexion.
  useEffect(() => { dispatch(loadClientPreferences({ force: true })); }, [dispatch]);
  return (
    <section className={page}>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={heading}>
            Mes <span className="text-client-primary">favoris.</span>
          </h1>
          <p className="mt-2 text-client-muted">
            Retrouvez vos plats préférés, enregistrés dans votre compte.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {status === "ready" && (
            <span
              className="inline-flex items-center gap-2 rounded-full border border-client-line bg-client-surface px-4 py-3 text-sm font-bold text-client-primary"
            >
              <Heart size={18} />
              {favorites.length} article(s)
            </span>
          )}
          <button type="button" className={secondary} disabled={busy} onClick={refresh}>
            <RefreshCw size={17} className={status === "loading" ? "animate-spin" : ""} />
            Actualiser
          </button>
        </div>
      </div>
      {status === "idle" || status === "loading" ? (
        <LoadingState text="Chargement de vos favoris…" />
      ) : status === "error" ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : favorites.length ? (
        <div className={productGrid}>
          {favorites.map((product) => (
            <ClientProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Aucun favori"
          description="Touchez le cœur d’un plat pour le retrouver ici."
        >
          <Link to={R.MENU} className={primary}>
            Découvrir le menu <ArrowRight size={18} />
          </Link>
        </EmptyState>
      )}
    </section>
  );
}
