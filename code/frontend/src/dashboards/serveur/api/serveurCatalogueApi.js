import api from "../../../api/axios";
import ENDPOINTS from "../../../tools/Endpoints";
import { effectivePrice } from "../../../client/cart";

const MAX_PAGES = 10;

export async function getPublicProducts(signal) {
  const collected = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { data } = await api.get(ENDPOINTS.CATALOGUE.GET_ALL, {
      params: { page, taille: 100 },
      signal,
    });
    if (Array.isArray(data)) {
      return data;
    }
    const items = Array.isArray(data?.elements) ? data.elements : [];
    collected.push(...items);
    const total = Number(data?.total);
    if (!items.length || !Number.isFinite(total) || collected.length >= total) {
      break;
    }
  }
  return collected;
}

export async function getPublicCategories(signal) {
  try {
    const { data } = await api.get(ENDPOINTS.CATALOGUE.CATEGORIES, { signal });
    const list = Array.isArray(data)
      ? data
      : Array.isArray(data?.elements)
        ? data.elements
        : [];
    return list.filter((c) => c?.actif !== false);
  } catch {
    return [];
  }
}

export async function getPublicProductDetail(id, signal) {
  const { data } = await api.get(ENDPOINTS.CATALOGUE.GET_ONE(id), { signal });
  return data;
}

export function extractProductPrice(product, quantity = 1) {
  if (product?.prixUnitaire != null) {
    const value = effectivePrice(product, quantity);
    if (Number.isFinite(value) && value >= 0) return value;
  }
  const raw =
    product?.prixFinal ??
    product?.prixEffectif ??
    product?.prixPromotionnel ??
    product?.prixPromo ??
    product?.promotion?.prixReduit ??
    product?.prixUnitaire ??
    product?.prix ??
    product?.prixBase ??
    0;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

export function extractOriginalPrice(product) {
  const raw = product?.prixInitial ?? product?.prixBase ?? product?.prixUnitaire ?? product?.prix;
  const original = Number(raw);
  const effective = extractProductPrice(product);
  if (Number.isFinite(original) && original > effective) return original;
  return null;
}

export function extractCategoryKey(product) {
  if (product?.categorieId != null) return `id:${product.categorieId}`;
  if (product?.categorie?.id != null) return `id:${product.categorie.id}`;
  if (typeof product?.categorie === "string" && product.categorie.trim()) {
    return `code:${product.categorie.trim()}`;
  }
  return "";
}

export function extractCategoryLabel(product) {
  return (
    product?.categorieNom ||
    product?.categorie?.nom ||
    (typeof product?.categorie === "string" ? product.categorie : "") ||
    "Autres"
  );
}

export function resolveProductImage(product) {
  const raw = product?.imageUrl || product?.photoUrl || product?.image || "";
  if (!raw || typeof raw !== "string") return "";
  if (/^(https?:|data:)/i.test(raw)) return raw;
  const base = (api.defaults.baseURL || "").replace(/\/+$/, "");
  if (raw.startsWith("/")) return `${base}${raw}`;
  return `${base}${ENDPOINTS.MEDIA.PRODUCT_IMAGE_PREFIX}${raw}`;
}

export function extractIngredients(detail) {
  const raw =
    (Array.isArray(detail?.composition) && detail.composition) ||
    (Array.isArray(detail?.lignesRecette) && detail.lignesRecette) ||
    (Array.isArray(detail?.recette?.lignes) && detail.recette.lignes) ||
    (Array.isArray(detail?.recette) && detail.recette) ||
    (Array.isArray(detail?.ingredients) && detail.ingredients) ||
    [];
  const byId = new Map();
  for (const item of raw) {
    const id = Number(item?.ingredientId ?? item?.ingredient?.id ?? item?.id);
    const nom =
      item?.designation ||
      item?.ingredientNom ||
      item?.ingredient?.designation ||
      item?.ingredient?.nom ||
      item?.nom ||
      "";
    if (!Number.isInteger(id) || id <= 0 || !nom || byId.has(id)) continue;
    byId.set(id, { id, nom, retirable: item.retirable === true });
  }
  return [...byId.values()];
}
