import { Link } from "react-router-dom";
import {
  ArrowRight,
  Sparkles,
  BadgePercent,
  Flame,
  Utensils,
} from "lucide-react";
import { clientCatalogueApi } from "../api/clientApi";
import useClientResource from "../hooks/useClientResource";
import { CLIENT_ROUTES as R } from "../../routers/router";
import ClientProductCard from "../components/ClientProductCard";
import ClientCategoryCard from "../components/ClientCategoryCard";
import ClientHomeHeroSlider from "../components/ClientHomeHeroSlider";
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
const loadSpecial = (signal) =>
  clientCatalogueApi.products({ page: 1, taille: 4, special: true }, signal);
const loadOffers = (signal) =>
  clientCatalogueApi.products({ page: 1, taille: 4, promotion: true }, signal);
const loadNewProducts = (signal) => clientCatalogueApi.newProducts(signal);
const loadTrending = (signal) => clientCatalogueApi.trending(signal);
const loadCategories = (signal) => clientCatalogueApi.categories(signal);

export default function ClientHome() {
  const newProducts = useClientResource(loadNewProducts);
  const trending = useClientResource(loadTrending);
  const featured = useClientResource(loadFeatured);
  const categories = useClientResource(loadCategories);
  const special = useClientResource(loadSpecial);
  const offers = useClientResource(loadOffers);
  return (
    <div className="pb-12">
      <section className={`${container} pt-7 sm:pt-10 lg:pt-14`}>
        <ClientHomeHeroSlider
          title="Le goût des"
          accent="bons moments."
          description="Une petite faim, une grande envie ? Parcourez notre carte et composez votre sélection, à votre rythme."
          image="restaurant-hero.webp"
          teamImage="team-hero.webp"
          teamAction={
            <Link to={R.TEAM} className={primary}>
              Rencontrer l'équipe <ArrowRight size={21} />
            </Link>
          }
        >
          <Link to={R.MENU} className={primary}>
            Découvrir le menu <ArrowRight size={21} />
          </Link>
        </ClientHomeHeroSlider>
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
        {(newProducts.data?.elements?.length ?? 0) > 0 && (
        <FeaturedSelection
          request={newProducts}
          to={R.MENU}
          title="Les nouveautés."
          description="Les plats ajoutés depuis moins de 7 jours."
          Icon={Utensils}
        />
      )}
      <FeaturedSelection
        request={trending}
        to={R.MENU}
        title="Les plats tendance."
        description="Les plats les plus commandés ces 30 derniers jours."
        Icon={Flame}
      />
      <FeaturedSelection
        request={offers}
        to={R.PROMOTIONS}
        title="Les bonnes affaires."
        description="Vos plats à prix réduit."
        Icon={BadgePercent}
      />
      <FeaturedSelection
        request={special}
        to={R.SPECIAL}
        title="Le menu spécial."
        description="Nos créations et recettes revisitées."
        Icon={Sparkles}
      />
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

function FeaturedSelection({ request, to, title, description, Icon }) {
  // La section n'affiche que les produits réellement classés dans cette sélection.
  return (
    <section className={`${container} pt-9 sm:pt-12`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-client-line bg-client-surface px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-client-gold-soft text-client-primary">
            <Icon size={25} />
          </span>
          <div className="min-w-0">
            <h2 className={sectionTitle}>{title}</h2>
            <p className="mt-1 text-sm text-client-muted">{description}</p>
          </div>
        </div>
        <Link to={to} className={textLink}>
          Tout découvrir <ArrowRight size={17} />
        </Link>
      </div>
      {request.loading ? (
        <LoadingState />
      ) : request.error ? (
        <ErrorState message={request.error} onRetry={request.retry} />
      ) : request.data?.elements.length ? (
        <div className={productGrid}>
          {request.data.elements.map((product) => (
            <ClientProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <p className="px-4 text-sm text-client-muted">
          Aucun article disponible pour le moment.
        </p>
      )}
    </section>
  );
}
