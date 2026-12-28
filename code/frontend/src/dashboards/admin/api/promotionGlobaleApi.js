import api from "../../../api/axios";
import ENDPOINTS from "../../../tools/Endpoints";

const E = ENDPOINTS.PROMOTIONS_GLOBALES;

export async function getPromotionsGlobales(signal) {
  const { data } = await api.get(E.GET_ALL, { signal });
  if (!Array.isArray(data)) throw new Error("Réponse des promotions invalide.");
  return data;
}

export const deletePromotionGlobale=id=>api.delete(E.UPDATE(id));
export async function savePromotionGlobale(id, payload) {
  const { data } = id == null
    ? await api.post(E.CREATE, payload)
    : await api.put(E.UPDATE(id), payload);
  return data;
}
