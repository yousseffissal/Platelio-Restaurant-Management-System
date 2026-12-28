// Centralise les appels HTTP du portail client.
import axios from "axios";
import ENDPOINTS from "../../tools/Endpoints";

// Instance indépendante : aucun jeton du personnel ni intercepteur employé.
export const clientHttp = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || "http://localhost:8080")
    .replace(/\/+$/, "")
    .replace(/\/api$/, ""),
  headers: { Accept: "application/json", "Content-Type": "application/json" },
});

export const CLIENT_TOKEN_KEY = "platelio_client_token";

function authConfig(token, signal) {
  return { headers: { Authorization: `Bearer ${token}` }, signal };
}

export const clientAuthApi = {
  async register(form) {
    return (await clientHttp.post(ENDPOINTS.CLIENT_AUTH.REGISTER, form)).data
      .profil;
  },
  async login(form) {
    return (await clientHttp.post(ENDPOINTS.CLIENT_AUTH.LOGIN, form)).data;
  },
  async me(token, signal) {
    return (
      await clientHttp.get(ENDPOINTS.CLIENT_AUTH.ME, authConfig(token, signal))
    ).data.profil;
  },
  async logout(token) {
    await clientHttp.post(
      ENDPOINTS.CLIENT_AUTH.LOGOUT,
      null,
      authConfig(token),
    );
  },
};

// Date du début de lecture : une réponse plus ancienne ne doit pas écraser un vote récent.
const withRatingsReadAt = (product, ratingsReadAt) => ({ ...product, ratingsReadAt });

export const clientCatalogueApi = {
  async trending(signal) {
    const ratingsReadAt = Date.now();
    const { data } = await clientHttp.get(ENDPOINTS.CATALOGUE.TENDANCES, {
      params: { limite: 4 }, signal,
    });
    if (!Array.isArray(data)) throw new Error("Réponse des tendances invalide.");
    return { elements: data.map(product => withRatingsReadAt(product, ratingsReadAt)) };
  },
  async newProducts(signal) {
    const ratingsReadAt = Date.now();
    const { data } = await clientHttp.get(ENDPOINTS.CATALOGUE.NOUVEAUTES, {
      params: { limite: 4 }, signal,
    });
    if (!Array.isArray(data)) throw new Error("Réponse des nouveautés invalide.");
    return { elements: data.map(product => withRatingsReadAt(product, ratingsReadAt)) };
  },
  async categories(signal) {
    const { data } = await clientHttp.get(ENDPOINTS.CATALOGUE.CATEGORIES, {
      signal,
    });
    if (!Array.isArray(data))
      throw new Error("Réponse des catégories invalide.");
    return data;
  },
  async products(params, signal) {
    const ratingsReadAt = Date.now();
    const { data } = await clientHttp.get(ENDPOINTS.CATALOGUE.GET_ALL, {
      params,
      signal,
    });
    if (
      !Array.isArray(data?.elements) ||
      !Number.isInteger(data.page) ||
      !Number.isInteger(data.taille) ||
      !Number.isInteger(data.total)
    ) {
      throw new Error("Réponse du catalogue invalide.");
    }
    return {
      ...data,
      elements: data.elements.map((product) => withRatingsReadAt(product, ratingsReadAt)),
    };
  },
  async product(id, signal) {
    const ratingsReadAt = Date.now();
    const { data } = await clientHttp.get(ENDPOINTS.CATALOGUE.GET_ONE(id), { signal });
    return withRatingsReadAt(data, ratingsReadAt);
  },
};

const P = ENDPOINTS.CLIENT_PREFERENCES;

export const clientPreferencesApi = {
  async favorites(token, signal) {
    const ratingsReadAt = Date.now();
    const { data } = await clientHttp.get(P.FAVORIS, authConfig(token, signal));
    if (!Array.isArray(data)) throw new Error("Réponse des favoris invalide.");
    return data.map((product) => withRatingsReadAt(product, ratingsReadAt));
  },
  async ratings(token, signal) {
    const { data } = await clientHttp.get(P.EVALUATIONS, authConfig(token, signal));
    if (!data || typeof data !== "object" || Array.isArray(data))
      throw new Error("Réponse des évaluations invalide.");
    return data;
  },
  async addFavorite(token, id) {
    const { data } = await clientHttp.put(P.FAVORI(id), null, authConfig(token));
    return withRatingsReadAt(data, Date.now());
  },
  async removeFavorite(token, id) {
    await clientHttp.delete(P.FAVORI(id), authConfig(token));
  },
  async rate(token, id, note) {
    const request = note === 0
      ? clientHttp.delete(P.EVALUATION(id), authConfig(token))
      : clientHttp.put(P.EVALUATION(id), { note }, authConfig(token));
    const { data } = await request;
    if (data?.produitId !== id || data.note !== note ||
        !Number.isFinite(data.noteMoyenne) || !Number.isInteger(data.nombreEvaluations))
      throw new Error("Réponse de l’évaluation invalide.");
    return { ...data, ratingsReadAt: Date.now() };
  },
};

export function clientError(error) {
  if (!error?.response && error?.code === "ERR_NETWORK")
    return "Impossible de joindre le restaurant. Vérifiez votre connexion et réessayez.";
  const message = error?.response?.data?.message;
  if (typeof message === "string" && message.trim()) return message;
  return error?.response?.status === 401
    ? "Votre session est expirée ou vos identifiants sont incorrects."
    : error?.response?.status === 404
      ? "Cet article n’est plus disponible."
      : "Une erreur est survenue. Veuillez réessayer.";
}
