import { useCallback, useEffect, useRef, useState } from "react";
import { AuthContext } from "./AuthContext";
import api, { SESSION_EXPIRED_EVENT } from "../api/axios";
import ENDPOINTS from "../tools/Endpoints";

export default function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [permissions, setPermissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loggingOut, setLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");
    const logoutPending = useRef(false);

    const clearSession = useCallback(() => {
        sessionStorage.removeItem("platelio_token");
        setUser(null);
        setPermissions([]);
        setLogoutError("");
    }, []);

    useEffect(() => {
        let active = true;
        const controller = new AbortController();

        function onExpired() {
            clearSession();
        }

        window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);

        async function fetchUser() {
            const token = sessionStorage.getItem("platelio_token");
            if (!token) {
                if (active) setLoading(false);
                return;
            }

            try {
                const response = await api.get(ENDPOINTS.AUTH.ME, { signal: controller.signal });

                if (!active || token !== sessionStorage.getItem("platelio_token")) return;

                setUser(response.data.profil);
                setPermissions(response.data.permissions || []);
            } catch {
                if (active && token === sessionStorage.getItem("platelio_token"))
                    clearSession();
            } finally {
                if (active) setLoading(false);
            }
        }

        fetchUser();

        return () => {
            active = false;
            controller.abort();
            window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
        };
    }, [clearSession]);

    async function login(formData) {
        const response = await api.post(ENDPOINTS.AUTH.LOGIN, formData);
        const { token, profil, permissions: returnedPermissions } = response.data;

        // Le backend a déjà créé la session et vérifié le compte.
        sessionStorage.setItem("platelio_token", token);
        setUser(profil);
        setPermissions(returnedPermissions || []);
        setLogoutError("");
        return profil;
    }

    async function logout() {
        if (logoutPending.current) return false;

        const token = sessionStorage.getItem("platelio_token");
        if (!token) {
            clearSession();
            return true;
        }

        logoutPending.current = true;
        setLoggingOut(true);
        setLogoutError("");

        try {
            await api.post(ENDPOINTS.AUTH.LOGOUT);
            if (sessionStorage.getItem("platelio_token") === token) clearSession();
            return true;
        } catch (error) {
            // 401 : la session est déjà invalide côté serveur.
            if (error.response?.status === 401) {
                if (sessionStorage.getItem("platelio_token") === token) clearSession();
                return true;
            }
            // En cas de panne réseau, ne pas annoncer une déconnexion réussie.
            if (sessionStorage.getItem("platelio_token") === token)
                setLogoutError("Impossible de terminer la session sur le serveur. Vérifiez la connexion et réessayez.");
            return false;
        } finally {
            logoutPending.current = false;
            setLoggingOut(false);
        }
    }

    return (
        <AuthContext.Provider value={{
            user, permissions, loading, loggingOut, login, logout,
            isAuthenticated: Boolean(user)
        }}>
            {children}
            {logoutError && (
                <div role="alert" className="fixed bottom-4 left-4 right-4 z-[60] mx-auto flex max-w-xl items-center gap-3 rounded-xl border border-red-200 bg-white p-4 text-sm text-red-800 shadow-lg">
                    <span className="flex-1">{logoutError}</span>
                    <button type="button" className="font-semibold underline" disabled={loggingOut} onClick={() => void logout()}>Réessayer</button>
                    <button type="button" className="font-semibold" aria-label="Fermer" onClick={() => setLogoutError("")}>×</button>
                </div>
            )}
        </AuthContext.Provider>
    );
}
