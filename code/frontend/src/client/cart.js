const LEGACY_CART_KEY = "platelio_client_cart_v1";
export const MAX_QUANTITY = 99;
export const MAX_LINES = 50;

// Les prix remisés sont calculés par le serveur ; le panier choisit l'offre éligible.
export function promotionOffers(product) {
  // Compatibilité avec l'ancien catalogue (remise à partir d'une unité).
  const source = Array.isArray(product?.promotions) ? product.promotions
    : Number(product?.remisePourcentage) > 0
      ? [{
        pourcentage: product.remisePourcentage,
        quantiteMin: product.quantiteMinPromotion ?? 1,
        prixRemise: product.prixEffectif
      }]
      : [];
  return source
    .filter((offer) => offer != null)
    .map((offer) => ({
      pourcentage: Number(offer.pourcentage),
      quantiteMin: Number(offer.quantiteMin),
      prixRemise: Number(offer.prixRemise),
    }))
    .filter((offer) =>
      offer.pourcentage > 0 && offer.pourcentage <= 100 &&
      Number.isInteger(offer.quantiteMin) && offer.quantiteMin >= 1 &&
      offer.quantiteMin <= MAX_QUANTITY &&
      Number.isFinite(offer.prixRemise) && offer.prixRemise >= 0 &&
      offer.prixRemise <= Number(product.prixUnitaire))
    .sort((a, b) => b.pourcentage - a.pourcentage || a.quantiteMin - b.quantiteMin);
}
export const bestOffer = (product) => promotionOffers(product)[0];
export const hasDiscount = (product) => Boolean(bestOffer(product));
export const eligibleOffer = (product, quantity = product?.quantity ?? 1) =>
  promotionOffers(product).find((offer) => quantity >= offer.quantiteMin);
export const effectivePrice = (product, quantity = product?.quantity ?? 1) =>
  eligibleOffer(product, quantity)?.prixRemise ?? Number(product?.prixUnitaire);
export function nextOffer(product, quantity) {
  const active = eligibleOffer(product, quantity);
  return promotionOffers(product)
    .filter((offer) => offer.quantiteMin > quantity && offer.pourcentage > (active?.pourcentage ?? 0))
    .sort((a, b) => a.quantiteMin - b.quantiteMin || b.pourcentage - a.pourcentage)[0];
}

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
    cartKey: `${product.id}:${[...(product.ingredientsExclus ?? [])].sort((a,b)=>a-b).join(",")}`,
    ingredientsExclus: [...(product.ingredientsExclus ?? [])],
    sans: (product.composition ?? []).filter(i => (product.ingredientsExclus ?? []).includes(i.ingredientId)).map(i => i.designation),
    nom: product.nom,
    prixUnitaire: Number(product.prixUnitaire),
    prixEffectif: bestOffer(product)?.prixRemise ?? Number(product.prixUnitaire),
    remisePourcentage: bestOffer(product)?.pourcentage ?? 0,
    quantiteMinPromotion: bestOffer(product)?.quantiteMin ?? 1,
    promotions: promotionOffers(product),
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
    (sum, item) => sum + unitCents(effectivePrice(item, item.quantity)) * item.quantity,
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

