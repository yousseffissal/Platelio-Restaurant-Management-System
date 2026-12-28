import api from "./axios";
import ENDPOINTS from "../tools/Endpoints";

export async function uploadProductImage(id, file) {
  const data = new FormData();
  data.append("image", file);
  const response = await api.post(ENDPOINTS.PRODUITS.IMAGE(id), data, {
    // Axios dans le navigateur construit la frontière multipart avec FormData.
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function deleteProductImage(id) {
  await api.delete(ENDPOINTS.PRODUITS.IMAGE(id));
}

export function productImageUrl(path) {
  if (!path) return null;
  if (path.startsWith(ENDPOINTS.MEDIA.PRODUCT_IMAGE_PREFIX)) {
    // URL relative à l'origine de l'API, pas au serveur Vite.
    const base = import.meta.env.VITE_API_URL || "http://localhost:8080";
    return new URL(path, new URL(base, window.location.origin)).href;
  }
  // URL HTTPS ou fichier statique du frontend (compatibilité existante).
  return path;
}
