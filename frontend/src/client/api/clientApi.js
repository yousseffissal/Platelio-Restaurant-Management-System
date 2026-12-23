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

export const clientCatalogueApi = {
  async categories(signal) {
    const { data } = await clientHttp.get(ENDPOINTS.CATALOGUE.CATEGORIES, {
      signal,
    });
    if (!Array.isArray(data))
      throw new Error("Réponse des catégories invalide.");
    return data;
  },
  async products(params, signal) {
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
    return data;
  },
  async product(id, signal) {
    return (await clientHttp.get(ENDPOINTS.CATALOGUE.GET_ONE(id), { signal }))
      .data;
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
