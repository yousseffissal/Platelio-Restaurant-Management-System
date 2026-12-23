import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowRight, Heart } from "lucide-react";
import { selectFavorites } from "../../store/clientPreferencesSlice";
import { CLIENT_ROUTES as R } from "../../routers/router";
import ClientProductCard from "../components/ClientProductCard";
import { EmptyState } from "../components/ClientUI";
import { page, heading, primary, productGrid } from "../clientStyles";

export default function ClientFavorites() {
  const favorites = useSelector(selectFavorites);
  return (
    <section className={page}>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={heading}>
            Mes <span className="text-client-primary">favoris.</span>
          </h1>
          <p className="mt-2 text-client-muted">
            Retrouvez vos plats préférés pendant votre session.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-client-line bg-client-surface px-4 py-3 text-sm font-bold text-client-primary">
          <Heart size={18} />
          {favorites.length} article(s)
        </span>
      </div>
      {favorites.length ? (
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
