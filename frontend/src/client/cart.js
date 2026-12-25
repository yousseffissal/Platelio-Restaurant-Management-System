const LEGACY_CART_KEY = "platelio_client_cart_v1";
export const MAX_QUANTITY = 99;
export const MAX_LINES = 50;

// prixUnitaire reste le prix catalogue avant remise.
export const effectivePrice = (product) => product?.prixEffectif ?? product?.prixUnitaire;
export const hasDiscount = (product) => Number(product?.remisePourcentage) > 0;

export function toCartItem(product, quantity = 1) {
  if (
    !Number.isSafeInteger(product?.id) ||
    product.id <= 0 ||
    typeof product.nom !== "string" ||
    !product.nom.trim() ||
    !["number", "string"].includes(typeof product.prixUnitaire) ||
    (typeof product.prixUnitaire === "string" &&
      !product.prixUnitaire.trim()) ||
    !Number.isFinite(Number(product.prixUnitaire)) ||
    Number(product.prixUnitaire) < 0 ||
    Number(product.prixUnitaire) > 99999999.99 ||
    !Number.isFinite(Number(effectivePrice(product))) ||
    Number(effectivePrice(product)) < 0 ||
    Number(effectivePrice(product)) > Number(product.prixUnitaire) ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > MAX_QUANTITY
  )
    return null;
  return {
    id: product.id,
    nom: product.nom,
    prixUnitaire: Number(product.prixUnitaire),
    prixEffectif: Number(effectivePrice(product)),
    remisePourcentage: Number(product.remisePourcentage || 0),
    imageUrl: typeof product.imageUrl === "string" ? product.imageUrl : null,
    categorieNom:
      typeof product.categorieNom === "string" ? product.categorieNom : "",
    quantity,
  };
}

// Migration : supprime uniquement l'ancienne sauvegarde du panier.
export function removeLegacyCart(storage) {
  try {
    storage?.removeItem(LEGACY_CART_KEY);
  } catch {
    // Aucun stockage n'est nécessaire au nouveau panier.
  }
}

export const unitCents = (value) => Math.round(Number(value) * 100);
export const subtotalCents = (items) =>
  items.reduce(
    (sum, item) => sum + unitCents(effectivePrice(item)) * item.quantity,
    0,
  );
export const formatPrice = (value) =>
  new Intl.NumberFormat("fr-MA", {
    style: "currency",
    currency: "MAD",
  }).format(value);

// Estimation provisoire de la livraison ; la cuisine conserve son propre délai.
export const DELIVERY_TIME_MIN = 20;
export const estimatedArrival = (product) =>
  Number(product.tempsPreparationEstimeMin || 0) + DELIVERY_TIME_MIN;
