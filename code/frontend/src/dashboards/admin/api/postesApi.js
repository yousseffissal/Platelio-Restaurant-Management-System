import api from "../../../api/axios";
import ENDPOINTS from "../../../tools/Endpoints";

const P = ENDPOINTS.CUISINE.POSTES;

export async function getPostesCuisine(signal) {
  const { data } = await api.get(P.GET_ALL, { signal });
  if (!Array.isArray(data)) throw new Error("Format des postes de cuisine inattendu.");
  return data;
}

export async function savePosteCuisine(id, payload) {
  const { data } = id == null
    ? await api.post(P.CREATE, payload)
    : await api.put(P.UPDATE(id), payload);
  return data;
}

export async function deletePosteCuisine(id) {
  await api.delete(P.DELETE(id));
}
