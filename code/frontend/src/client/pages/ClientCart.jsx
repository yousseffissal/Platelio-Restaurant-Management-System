// Récapitule le panier et pilote la validation de la commande.
import { useCallback, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ShoppingBag,
  Trash2,
  ArrowRight,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import {
  refreshCartItem,
  removeFromCart,
  selectCartCount,
  selectCartItems,
  setCartQuantity,
} from "../../store/cartSlice";
import { clientCatalogueApi } from "../api/clientApi";
import useClientResource from "../hooks/useClientResource";
import { CLIENT_ROUTES as R } from "../../routers/router";
import { effectivePrice, formatPrice, unitCents } from "../cart";
import ProductPrice from "../components/ProductPrice";
import PromotionHint from "../components/PromotionHint";
import ClientCheckout from "../components/ClientCheckout";
import QuantityControl from "../components/QuantityControl";
import { BackToMenu, FoodImage, EmptyState } from "../components/ClientUI";
import {
  page,
  heading,
  primary,
  secondary,
  iconButton,
  accentIcon,
  panel,
} from "../clientStyles";

export default function ClientCart() {
  const dispatch = useDispatch();
  const items = useSelector(selectCartItems);
  const count = useSelector(selectCartCount);
  // Revalidation quand les références changent, pas à chaque clic +/-.
  const ids = items
    .map((item) => item.id)
    .sort((a, b) => a - b)
    .join(",");
  const load = useCallback(
    async (signal) => {
      if (!ids) return [];
      return Promise.all(
        ids.split(",").map(async (raw) => {
          const id = Number(raw);
          try {
            const product = await clientCatalogueApi.product(id, signal);
            return {
              id,
              status: product.disponible === true ? "available" : "unavailable",
              product,
            };
          } catch (error) {
            return {
              id,
              status:
                error.response?.status === 404 ? "unavailable" : "unknown",
            };
          }
        }),
      );
    },
    [ids],
  );
  const check = useClientResource(load);

  useEffect(() => {
    if (!check.data) return;
    for (const result of check.data) {
      if (result.status === "available")
        dispatch(refreshCartItem(result.product));
    }
  }, [check.data, dispatch]);

  const statusFor = (id) => check.data?.find((result) => result.id === id);
  const unavailable = items.filter(
    (item) => statusFor(item.id)?.status === "unavailable",
  );
  const unknown = items.some(
    (item) => statusFor(item.id)?.status === "unknown",
  );
  const totals = items
    .filter((item) => statusFor(item.id)?.status !== "unavailable")
    .reduce((total, item) => {
      const product = statusFor(item.id)?.product;
      return (
        total +
        unitCents(effectivePrice(product ?? item, item.quantity)) * item.quantity
      );
    }, 0);

  const savings = items
    .filter((item) => statusFor(item.id)?.status !== "unavailable")
    .reduce((total, item) => {
      const product = statusFor(item.id)?.product ?? item;
      return total + (unitCents(product.prixUnitaire) - unitCents(effectivePrice(product, item.quantity))) * item.quantity;
    }, 0);

  return (
    <section className={page}>
      <BackToMenu />
      <div className="mb-6 mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className={heading}>
            Mon <span className="text-client-primary">panier.</span>
          </h1>
          <p className="mt-2 text-client-muted">
            {count} article{count !== 1 ? "s" : ""} dans votre sélection.
          </p>
        </div>
        {items.length > 0 && (
          <button
            className={secondary}
            onClick={check.retry}
            disabled={check.loading}
          >
            <RefreshCw
              size={17}
              className={check.loading ? "animate-spin" : ""}
            />
            {" "}
            {check.loading ? "Vérification…" : "Actualiser les prix"}
          </button>
        )}
      </div>
      {!items.length ? (
        <EmptyState
          title="Votre panier est vide"
          description="Il est temps de découvrir notre carte."
        >
          <Link className={primary} to={R.MENU}>
            Explorer le menu <ArrowRight size={18} />
          </Link>
        </EmptyState>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_345px]">
          <div className="grid min-w-0 gap-3">
            {(unavailable.length > 0 || unknown || check.error) && (
              <div
                className="flex items-start gap-2 rounded-2xl bg-client-error-soft p-3 text-sm text-client-error"
                role="alert"
              >
                <AlertCircle size={19} />
                {unavailable.length > 0
                  ? "Certains articles ne sont plus disponibles. Retirez-les de votre panier."
                  : "Impossible de vérifier certains articles. Les prix affichés sont estimatifs."}
              </div>
            )}
            {items.map((item) => {
              const result = statusFor(item.id);
              const unavailable = result?.status === "unavailable";
              const currentProduct = result?.product ?? item;
              const price = effectivePrice(currentProduct, item.quantity);
              return (
                <article
                  className={`${panel} grid grid-cols-[76px_minmax(0,1fr)] items-center gap-3 p-3 sm:grid-cols-[90px_minmax(0,1fr)] lg:grid-cols-[90px_minmax(0,1fr)_auto]`}
                  key={item.cartKey}
                >
                  <FoodImage
                    product={item}
                    className="aspect-square h-auto w-full rounded-2xl"
                  />
                  <div className="grid min-w-0 gap-1">
                    <span className="break-words text-xs font-semibold text-client-primary">
                      {item.categorieNom}
                    </span>
                    {item.sans?.length > 0 && <p className="text-xs text-client-muted">Sans : {item.sans.join(", ")}</p>}
                    <Link to={R.PRODUCT(item.id)}>
                      <h2 className="break-words text-base font-extrabold">
                        {item.nom}
                      </h2>
                    </Link>
                    <p className="text-sm text-client-muted">
                      <ProductPrice
                        product={currentProduct}
                        quantity={item.quantity}
                        className="text-sm"
                      /> / unité
                    </p>
                    {!unavailable && <PromotionHint product={currentProduct} quantity={item.quantity} />}
                    {unavailable && (
                      <strong className="text-xs text-client-error">
                        Indisponible
                      </strong>
                    )}
                  </div>
                  <div
                    className="col-span-full flex flex-wrap items-center justify-end gap-2 border-t border-client-line pt-2 lg:col-span-1 lg:border-0 lg:pt-0"
                  >
                    {!unavailable && (
                      <QuantityControl
                        quantity={item.quantity}
                        onChange={(quantity) =>
                          dispatch(setCartQuantity({ id: item.cartKey, quantity }))
                        }
                        label={`Quantité — ${item.nom}`}
                      />
                    )}
                    <strong className="whitespace-nowrap text-sm font-extrabold text-client-primary">
                      {unavailable
                        ? "—"
                        : formatPrice((unitCents(price) * item.quantity) / 100)}
                    </strong>
                    <button
                      type="button"
                      className={`${iconButton} text-client-primary`}
                      onClick={() => dispatch(removeFromCart(item.cartKey))}
                      aria-label={`Retirer ${item.nom}`}
                    >
                      <Trash2 size={19} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          <aside className={`${panel} grid gap-4 p-5 lg:sticky lg:top-28`}>
            <span className={accentIcon}>
              <ShoppingBag size={24} />
            </span>
            <h2 className="text-xl font-extrabold">Récapitulatif</h2>
            <div
              className="flex flex-wrap items-baseline justify-between gap-2 border-t border-client-line pt-4"
            >
              <span className="text-sm text-client-muted">
                Sous-total estimé
              </span>
              <strong className="whitespace-nowrap text-xl font-extrabold text-client-primary">
                {formatPrice(totals / 100)}
              </strong>
            </div>
            {savings > 0 && (
              <div
                className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl bg-client-gold-soft px-3 py-2 text-sm font-bold text-client-ink"
              >
                <span>Vos économies</span>
                <span>{formatPrice(savings / 100)}</span>
              </div>
            )}
            <p className="text-sm text-client-muted">
              Sous-total des articles disponibles dans votre sélection.
            </p>
            <div
              className="flex items-start gap-2 rounded-2xl bg-client-gold-soft p-3 text-sm text-client-warning"
              role="note"
            >
              <AlertCircle size={19} />
              <p>
                <strong>Panier temporaire.</strong> Il sera vidé si vous
                actualisez ou fermez la page.
              </p>
            </div>
            <ClientCheckout
              items={items}
              productFor={(id) => statusFor(id)?.product}
              disabled={check.loading || Boolean(check.error) || unavailable.length > 0 || unknown || !check.data}
              total={totals / 100}
            />
            <Link className={`${secondary} w-full`} to={R.MENU}>
              Continuer mes achats
            </Link>
          </aside>
        </div>
      )}
    </section>
  );
}

