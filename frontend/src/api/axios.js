import axios from "axios";
import ENDPOINTS from "../tools/Endpoints";

export const SESSION_EXPIRED_EVENT = "platelio:session-expired";

// Les chemins centralisés contiennent déjà /api. Accepte aussi l’ancien .env.
const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8080")
    .replace(/\/+$/, "").replace(/\/api$/, "");

const api = axios.create({
    baseURL: API_URL,
    headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
    },
});

api.interceptors.request.use((config) => {
    // Le login est public : ne pas transmettre une ancienne session.
    const token = config.url === ENDPOINTS.AUTH.LOGIN
        ? null : sessionStorage.getItem("platelio_token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        config.platelioToken = token;
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const requestToken = error.config?.platelioToken;
        // Une réponse tardive portant sur une ancienne session ne doit pas
        // déconnecter une nouvelle session créée entre-temps.
        if (error.response?.status === 401 && requestToken
                && requestToken === sessionStorage.getItem("platelio_token")) {
            sessionStorage.removeItem("platelio_token");
            window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
        }

        return Promise.reject(error);
    }
);

export default api;
