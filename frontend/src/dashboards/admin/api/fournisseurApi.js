import api from "../../../api/axios";
import ENDPOINTS from "../../../tools/Endpoints";

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== undefined && v !== null && v !== "",
    ),
  );
}

// --- Fournisseurs ---
export async function getFournisseurs(signal) {
  const { data } = await api.get(ENDPOINTS.FOURNISSEURS.GET_ALL, { signal });
  return Array.isArray(data) ? data : [];
}

export async function createFournisseur(payload) {
  const { data } = await api.post(ENDPOINTS.FOURNISSEURS.CREATE, payload);
  return data;
}

export async function updateFournisseur(id, payload) {
  const { data } = await api.put(ENDPOINTS.FOURNISSEURS.UPDATE(id), payload);
  return data;
}

// --- Commandes fournisseurs ---
export async function getCommandesFournisseurs(params = {}, signal) {
  const { data } = await api.get(ENDPOINTS.COMMANDES_FOURNISSEURS.GET_ALL, {
    params: cleanParams(params),
    signal,
  });
  return Array.isArray(data) ? data : [];
}

export async function createCommandeFournisseur(payload) {
  const { data } = await api.post(
    ENDPOINTS.COMMANDES_FOURNISSEURS.CREATE,
    payload,
  );
  return data;
}

export async function getSuggestionsCommandes(signal) {
  const { data } = await api.get(
    ENDPOINTS.COMMANDES_FOURNISSEURS.SUGGESTIONS,
    { signal },
  );
  return Array.isArray(data) ? data : [];
}

export async function getCommandeFournisseurDetail(id, signal) {
  const { data } = await api.get(
    ENDPOINTS.COMMANDES_FOURNISSEURS.DETAIL(id),
    { signal },
  );
  return data;
}

export async function updateCommandeStatut(id, statut) {
  const { data } = await api.patch(ENDPOINTS.COMMANDES_FOURNISSEURS.STATUT(id), {
    statut,
  });
  return data;
}

export async function receptionnerCommande(id, payload) {
  const { data } = await api.post(
    ENDPOINTS.COMMANDES_FOURNISSEURS.RECEPTION(id),
    payload,
  );
  return data;
}

export async function getIngredients(signal) {
  const { data } = await api.get(ENDPOINTS.STOCK.INGREDIENTS, { signal });
  return Array.isArray(data) ? data : [];
}

export async function envoyerCommande(id) {
  const { data } = await api.post(ENDPOINTS.COMMANDES_FOURNISSEURS.ENVOI(id), {}, { timeout: 90000 });
  return data;
}
