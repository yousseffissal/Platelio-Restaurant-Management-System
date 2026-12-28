// Présente le catalogue et ses filtres.
import { useCallback } from "react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
  BadgePercent,
  Utensils,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { CLIENT_ROUTES as R } from "../../routers/router";
import { clientCatalogueApi } from "../api/clientApi";
import useClientResource from "../hooks/useClientResource";
import ClientProductCard from "../components/ClientProductCard";
import ClientHeroBanner from "../components/ClientHeroBanner";
import {
  page as pageStyle,
  sectionTitle,
  productGrid,
  secondary,
  iconButton,
} from "../clientStyles";
import { EmptyState, ErrorState, LoadingState } from "../components/ClientUI";

const loadCategories = (signal) => clientCatalogueApi.categories(signal);
const PAGE_SIZE = 12;
const integer = (value) =>
  /^\d+$/.test(value || "") &&
  Number.isSafeInteger(Number(value)) &&
  Number(value) > 0;

const SECTIONS = {
  all: {
    title: "Qu’est-ce qui vous",
    accent: "fait envie ?",
    description:
      "Explorez notre carte par catégorie ou retrouvez votre plat préféré.",
    label: "Toute la carte",
    image: "home-hero.webp",
  },

  special: {
    title: "Une carte",
    accent: "hors du commun.",
    description:
      "Découvrez nos créations et les recettes revisitées de la maison.",
    label: "Menu spécial",
    image: "special-hero.webp",
  },

  promotion: {
    title: "Plus de saveurs,",
    accent: "moins cher.",
    description:
      "Retrouvez tous les plats bénéficiant d’une remise en ce moment.",
    label: "Les promotions",
    image: "promotions-hero.webp",
  },
};

export default function ClientMenu({ section = "all" }) {
  const copy = SECTIONS[section];
  const [params, setParams] = useSearchParams();
  const q = (params.get("q") || "").slice(0, 120);
  const categorieId = integer(params.get("categorieId"))
    ? params.get("categorieId")
    : "";
  const page = integer(params.get("page"))
    ? Math.min(Number(params.get("page")), 100000)
    : 1;
  const categories = useClientResource(loadCategories);
  const loadProducts = useCallback(
    (signal) =>
      clientCatalogueApi.products(
        {
          page,
          taille: PAGE_SIZE,
          ...(q ? { q } : {}),
          ...(section === "special"
            ? { special: true }
            : section === "promotion"
              ? { promotion: true }
              : {}),
          ...(categorieId ? { categorieId } : {}),
        },
        signal,
      ),
    [page, q, categorieId, section],
  );
  const products = useClientResource(loadProducts);

  function update(values) {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries({ q, categorieId, ...values })) {
      if (value && !(key === "page" && Number(value) === 1))
        next.set(key, String(value));
    }
    setParams(next);
  }

  const totalPages = products.data
    ? Math.max(1, Math.ceil(products.data.total / products.data.taille))
    : 1;
  return (
    <section className={pageStyle}>
      <div className="mb-6">
        <ClientHeroBanner
          title={copy.title}
          accent={copy.accent}
          description={copy.description}
          image={copy.image}
        >
          <form
            key={q}
            className="flex w-full min-w-0 max-w-sm shrink-0 items-center gap-2 rounded-full border border-client-line bg-client-surface p-1.5 pl-4 text-client-muted shadow-client focus-within:ring-2 focus-within:ring-client-primary"
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              update({
                q: String(new FormData(event.currentTarget).get("q")).trim(),
                page: 1,
              });
            }}
          >
            <Search size={20} />
            <input
              className="min-w-0 flex-1 bg-transparent px-1 py-2 text-base outline-none placeholder:text-client-placeholder"
              name="q"
              aria-label="Rechercher un produit"
              placeholder="Rechercher un plat…"
              defaultValue={q}
              maxLength={120}
            />
            <button
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-client-primary text-white hover:bg-client-primary-hover"
              type="submit"
              aria-label="Rechercher"
            >
              <ArrowIcon />
            </button>
          </form>
        </ClientHeroBanner>
      </div>
      <nav
        aria-label="Les cartes du restaurant"
        className="mb-6 grid grid-cols-3 gap-2 rounded-3xl border border-client-line bg-client-surface p-1.5 sm:p-2"
      >
        {[
          [R.MENU, "Toute la carte", "all", Utensils],
          [R.SPECIAL, "Menu spécial", "special", Sparkles],
          [R.PROMOTIONS, "Promotions", "promotion", BadgePercent],
        ].map(([to, title, type, Icon]) => (
          <Link
            key={type}
            to={to}
            aria-current={section === type ? "page" : undefined}
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-3 text-center text-[11px] font-extrabold transition xs:text-sm sm:flex-row sm:gap-2 ${section === type ? "bg-client-primary text-white shadow-sm" : "text-client-ink hover:bg-client-soft hover:text-client-primary"}`}
          >
            <Icon size={19} className="shrink-0" /> {title}
          </Link>
        ))}
      </nav>
      <div className="mb-6 grid gap-3">
        <div
          className="flex flex-wrap gap-2"
          aria-label="Filtrer par catégorie"
        >
          <button
            type="button"
            aria-pressed={!categorieId}
            className={chipClass(!categorieId)}
            onClick={() => update({ categorieId: "", page: 1 })}
          >
            Toutes les catégories
          </button>
          {categories.data?.map((category) => (
            <button
              type="button"
              key={category.id}
              aria-pressed={String(category.id) === categorieId}
              className={chipClass(String(category.id) === categorieId)}
              onClick={() =>
                update({ categorieId: String(category.id), page: 1 })
              }
            >
              {category.nom}
            </button>
          ))}
        </div>
        {categories.error && (
          <ErrorState contained message={categories.error} onRetry={categories.retry} />
        )}
        {q && (
          <button
            type="button"
            className="flex w-fit max-w-full items-center gap-2 break-words rounded-full bg-client-soft px-3 py-2 text-sm font-semibold text-client-primary"
            onClick={() => update({ q: "", page: 1 })}
          >
            Recherche : {q} <X size={15} />
          </button>
        )}
      </div>
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className={sectionTitle}>
          {categories.data?.find((c) => String(c.id) === categorieId)?.nom ||
            copy.label}
        </h2>
        {products.data && (
          <span className="shrink-0 text-xs text-client-muted">
            {products.data.total} article{products.data.total !== 1 ? "s" : ""}
          </span>
        )}
      </div>
      {products.loading ? (
        <LoadingState />
      ) : products.error ? (
        <ErrorState message={products.error} onRetry={products.retry} />
      ) : products.data.elements.length ? (
        <div className={productGrid}>
          {products.data.elements.map((product) => (
            <ClientProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={
            section === "promotion" && !q && !categorieId
              ? "Aucune promotion en cours"
              : section === "special" && !q && !categorieId
                ? "Aucun plat spécial disponible"
                : "Aucun résultat"
          }
          description="Explorez une autre catégorie ou découvrez toute notre carte."
        >
          <Link className={secondary} to={R.MENU}>
            Voir tout le menu
          </Link>
        </EmptyState>
      )}
      {products.data && (totalPages > 1 || page > 1) && (
        <div className="mt-7 flex items-center justify-center gap-4 text-sm font-semibold">
          <button
            type="button"
            className={iconButton}
            aria-label="Page précédente"
            disabled={page <= 1}
            onClick={() => update({ page: page - 1 })}
          >
            <ChevronLeft size={19} />
          </button>
          <span>
            Page {page} sur {totalPages}
          </span>
          <button
            type="button"
            className={iconButton}
            aria-label="Page suivante"
            disabled={page >= totalPages}
            onClick={() => update({ page: page + 1 })}
          >
            <ChevronRight size={19} />
          </button>
        </div>
      )}
    </section>
  );
}

function chipClass(active) {
  return `min-h-11 max-w-full break-words rounded-full border px-4 py-2 text-sm font-semibold transition ${active ? "border-client-primary bg-client-primary text-white" : "border-client-line bg-client-surface text-client-muted hover:border-client-primary hover:text-client-primary"}`;
}

function ArrowIcon() {
  return <ChevronRight size={22} />;
}
