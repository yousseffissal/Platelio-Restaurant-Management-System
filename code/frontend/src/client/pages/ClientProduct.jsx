// Présente un produit et ses options de personnalisation.
import { useCallback, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Clock3,
  ShoppingBag,
  CheckCircle2,
  ArrowRight,
  Utensils,
  ChevronRight,
  Sparkles,
  Leaf,
} from "lucide-react";
import { clientCatalogueApi } from "../api/clientApi";
import useClientResource from "../hooks/useClientResource";
import useClientActions from "../hooks/useClientActions";
import {
  BackToMenu,
  ErrorState,
  LoadingState,
} from "../components/ClientUI";
import ClientProductImage from "../components/ClientProductImage";
import QuantityControl from "../components/QuantityControl";
import ProductPrice from "../components/ProductPrice";
import PromotionHint from "../components/PromotionHint";
import ClientProductCard from "../components/ClientProductCard";
import {
  FavoriteButton,
  ProductRating,
} from "../components/ClientProductActions";
import ClientErrorPage from "./ClientErrorPage";
import { effectivePrice, estimatedArrival, formatPrice, unitCents, hasDiscount } from "../cart";
import { CLIENT_ROUTES as R } from "../../routers/router";
import {
  page,
  heading,
  panel,
  primary,
  productGrid,
  sectionTitle,
  textLink,
  smallBadge,
} from "../clientStyles";

export default function ClientProduct() {
  const { id } = useParams();
  const valid =
    /^\d+$/.test(id || "") &&
    Number.isSafeInteger(Number(id)) &&
    Number(id) > 0;
  const load = useCallback(
    (signal) =>
      valid ? clientCatalogueApi.product(id, signal) : Promise.resolve(null),
    [id, valid],
  );
  const request = useClientResource(load);
  if (
    !valid ||
    request.status === 404 ||
    (!request.loading &&
      !request.error &&
      (!request.data || request.data.disponible !== true))
  )
    return <ClientErrorPage status={404} />;
  return (
    <section className={page}>
      <nav
        className="mb-5 flex flex-wrap items-center gap-2 text-sm text-client-muted"
        aria-label="Fil d’Ariane"
      >
        <Link to={R.HOME}>Accueil</Link>
        <ChevronRight size={14} />
        <BackToMenu />
      </nav>
      {request.loading ? (
        <LoadingState text="Chargement de l’article…" />
      ) : request.error ? (
        <ErrorState message={request.error} onRetry={request.retry} />
      ) : (
        <ProductDetail key={id} product={request.data} />
      )}
    </section>
  );
}

function ProductDetail({ product }) {
  const [quantity, setQuantity] = useState(1);
  const [exclus, setExclus] = useState([]);
  const { addProduct, requireClient, loading } = useClientActions();
  return (
    <>
      <article className={`${panel} grid overflow-hidden tablet:grid-cols-2`}>
        <div className="relative min-h-0 min-w-0">
          <ClientProductImage product={product} />
          <FavoriteButton
            product={product}
            className="absolute right-4 top-4"
          />
        </div>
        <div className="flex min-w-0 flex-col items-start justify-center gap-5 p-5 sm:p-9">
          <div className="flex flex-wrap gap-2">
            <span className={smallBadge}><Utensils size={15} /> {product.categorieNom || "À la carte"}</span>
            {product.estSpecial && <span
              className="inline-flex items-center gap-1 rounded-full bg-client-gold-soft px-3 py-1 text-xs font-bold"
            ><Sparkles size={15} /> Menu spécial</span>}
          </div>
          <h1 className={heading}>{product.nom}</h1>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-client-muted">
            <span className="inline-flex items-center gap-1.5 font-semibold text-client-green">
              <CheckCircle2 size={18} /> Disponible
            </span>
            {product.tempsPreparationEstimeMin >= 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Clock3 size={17} /> {estimatedArrival(product)} min · livraison
                estimée
              </span>
            )}
          </div>
          <ProductRating product={product} />
          {product.description && (
            <div className="w-full border-y border-client-line py-4">
              <h2 className="mb-2 text-base font-bold">À propos de ce plat</h2>
              <p className="whitespace-pre-wrap break-words leading-relaxed text-client-muted">
                {product.description}
              </p>
            </div>
          )}
          <section className="w-full">
            <h2 className="mb-2 flex items-center gap-2 font-bold"><Leaf size={18} className="text-client-primary" /> Ingrédients</h2>
            {product.composition?.length ? (
              <div className="space-y-2">
                {product.composition.some(i => i.retirable === true) && <button type="button" className={textLink} onClick={() => setExclus([])}>Tout sélectionner</button>}
                <ul className="flex flex-wrap gap-2">
                  {(product.composition ?? []).map(i => <li key={i.ingredientId} className="rounded-full border border-client-line px-3 py-2">
                  <label><input
                  type="checkbox"
                  className="accent-client-primary"
                  disabled={i.retirable !== true}
                  checked={i.retirable !== true || !exclus.includes(i.ingredientId)}
                  onChange={e => setExclus(old => e.target.checked ? old.filter(id => id !== i.ingredientId) : [...old, i.ingredientId])}
                /> {i.designation} {i.retirable !== true && <span className="ml-1 text-xs text-client-muted">(indispensable)</span>}</label>
                </li>)}
                </ul>
              </div>
            ) : <p className="text-sm text-client-muted">Composition non renseignée.</p>}
          </section>
          <div className="grid w-full gap-2">
            <div>
              <ProductPrice
                product={product}
                quantity={quantity}
                className="text-3xl tracking-tight"
                oldClassName="text-lg"
              />
              <p className="text-xs text-client-muted">Prix unitaire pour la quantité sélectionnée</p>
            </div>
            <PromotionHint product={product} quantity={quantity} />
            {hasDiscount(product) && <p className="text-xs text-client-muted">La remise est calculée sur la quantité totale de ce plat dans votre panier.</p>}
          </div>
          <div className="grid w-full gap-3">
            <div className="flex items-center gap-4 font-bold">
              <span>Quantité</span>
              <QuantityControl
                quantity={quantity}
                onChange={(value) => {
                  if (requireClient()) setQuantity(value);
                }}
              />
            </div>
            <button
              type="button"
              disabled={loading}
              className={`${primary} flex-wrap justify-between rounded-2xl px-4`}
              onClick={() => addProduct({...product, ingredientsExclus: exclus.filter(id => product.composition?.some(i => i.ingredientId === id && i.retirable === true))}, quantity)}
            >
              <span className="inline-flex items-center gap-2">
                <ShoppingBag size={20} /> Ajouter au panier
              </span>
              <strong className="whitespace-nowrap">
                {formatPrice(
                  (unitCents(effectivePrice(product, quantity)) * quantity) / 100,
                )}
              </strong>
            </button>
          </div>
          <Link className={textLink} to={R.CART}>
            Voir mon panier <ArrowRight size={18} />
          </Link>
        </div>
      </article>
      <RelatedProducts product={product} />
    </>
  );
}
function RelatedProducts({ product }) {
  const load = useCallback(
    (signal) =>
      clientCatalogueApi.products(
        {
          page: 1,
          taille: 5,
          ...(product.categorieId ? { categorieId: product.categorieId } : {}),
        },
        signal,
      ),
    [product.categorieId],
  );
  const request = useClientResource(load);
  const related =
    request.data?.elements
      .filter((item) => item.id !== product.id && item.disponible === true)
      .slice(0, 4) || [];
  if (!related.length) return null;
  return (
    <section className="pt-10">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className={sectionTitle}>À découvrir aussi.</h2>
        <Link to={R.MENU} className={textLink}>
          Tout le menu <ArrowRight size={18} />
        </Link>
      </div>
      <div className={productGrid}>
        {related.map((item) => (
          <ClientProductCard key={item.id} product={item} />
        ))}
      </div>
    </section>
  );
}
