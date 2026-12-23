import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { clientCatalogueApi } from "../api/clientApi";
import useClientResource from "../hooks/useClientResource";
import { CLIENT_ROUTES as R } from "../../routers/router";
import ClientProductCard from "../components/ClientProductCard";
import ClientCategoryCard from "../components/ClientCategoryCard";
import ClientHeroBanner from "../components/ClientHeroBanner";
import { LoadingState, ErrorState, EmptyState } from "../components/ClientUI";
import {
  container,
  primary,
  productGrid,
  sectionTitle,
  textLink,
} from "../clientStyles";

const loadFeatured = (signal) =>
  clientCatalogueApi.products({ page: 1, taille: 4 }, signal);
const loadCategories = (signal) => clientCatalogueApi.categories(signal);

export default function ClientHome() {
  const featured = useClientResource(loadFeatured);
  const categories = useClientResource(loadCategories);
  return (
    <div className="pb-12">
      <section className={`${container} pt-7 sm:pt-10 lg:pt-14`}>
        <ClientHeroBanner
          title="Le goût des"
          accent="bons moments."
          description="Une petite faim, une grande envie ? Parcourez notre carte et composez votre sélection, à votre rythme."
          image="restaurant-hero.webp"
        >
          <Link to={R.MENU} className={primary}>
            Découvrir le menu <ArrowRight size={21} />
          </Link>
        </ClientHeroBanner>
      </section>
      <section className={`${container} pt-9 sm:pt-12`}>
        <div className="mb-4 flex items-center justify-between gap-2 sm:mb-6">
          <h2 className={sectionTitle}>À chacun ses envies.</h2>
          <Link className={`${textLink} shrink-0 max-xs:text-xs`} to={R.MENU}>
            Toute la carte <ArrowRight size={17} />
          </Link>
        </div>
        {categories.loading ? (
          <LoadingState text="Chargement des catégories…" />
        ) : categories.error ? (
          <ErrorState message={categories.error} onRetry={categories.retry} />
        ) : categories.data.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(165px,1fr))] sm:gap-4">
            {categories.data.map((category) => (
              <ClientCategoryCard key={category.id} category={category} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Aucune catégorie disponible"
            description="Consultez l’ensemble de la carte."
          />
        )}
      </section>
      <section className={`${container} pt-9 sm:pt-12`}>
        <div className="mb-4 flex items-center justify-between gap-2 sm:mb-6">
          <h2 className={sectionTitle}>À savourer.</h2>
          <Link to={R.MENU} className={`${textLink} shrink-0 max-xs:text-xs`}>
            Voir le menu <ArrowRight size={17} />
          </Link>
        </div>
        {featured.loading ? (
          <LoadingState />
        ) : featured.error ? (
          <ErrorState message={featured.error} onRetry={featured.retry} />
        ) : featured.data.elements.length ? (
          <div className={productGrid}>
            {featured.data.elements.map((product) => (
              <ClientProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Aucun article disponible"
            description="Consultez le menu pour découvrir les produits disponibles."
          />
        )}
      </section>
    </div>
  );
}
