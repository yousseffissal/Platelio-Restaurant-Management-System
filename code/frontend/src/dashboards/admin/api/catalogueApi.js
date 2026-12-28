import api from "../../../api/axios";
import ENDPOINTS from "../../../tools/Endpoints";

export async function getProducts(params, signal) {
  const { data } = await api.get(ENDPOINTS.PRODUITS.GET_ALL, {
    params,
    signal,
  });
  if (
    !data ||
    !Array.isArray(data.elements) ||
    !Number.isInteger(data.page) ||
    data.page < 1 ||
    !Number.isInteger(data.taille) ||
    data.taille < 1 ||
    !Number.isInteger(data.total) ||
    data.total < 0
  ) {
    throw new Error("Format de pagination du catalogue inattendu.");
  }
  return data;
}

export async function getCategories(signal) {
  const { data } = await api.get(ENDPOINTS.CATEGORIES.GET_ALL, { signal });
  if (!Array.isArray(data)) throw new Error("Format des catégories inattendu.");
  return data;
}

export async function getProductTypes(signal) {
  const { data } = await api.get(ENDPOINTS.CATALOGUE.TYPES, { signal });
  if (!Array.isArray(data)) throw new Error("Format des types inattendu.");
  return data;
}

export async function saveProduct(id, payload) {
  const { data } =
    id == null
      ? await api.post(ENDPOINTS.PRODUITS.CREATE, payload)
      : await api.put(ENDPOINTS.PRODUITS.UPDATE(id), payload);
  return data;
}

export async function setProductAvailability(id, disponibleManuellement) {
  const { data } = await api.patch(ENDPOINTS.PRODUITS.DISPONIBILITE(id), {
    disponibleManuellement,
  });
  return data;
}

export async function saveCategory(id, payload) {
  const { data } =
    id == null
      ? await api.post(ENDPOINTS.CATEGORIES.CREATE, payload)
      : await api.put(ENDPOINTS.CATEGORIES.UPDATE(id), payload);
  return data;
}

export async function setCategoryActive(id, actif) {
  const { data } = await api.patch(ENDPOINTS.CATEGORIES.ACTIVATION(id), {
    actif,
  });
  return data;
}
