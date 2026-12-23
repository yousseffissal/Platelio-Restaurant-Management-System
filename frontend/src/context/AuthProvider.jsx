import { useCallback, useEffect, useRef, useState } from "react";
import { AuthContext } from "./AuthContext";
import api, { SESSION_EXPIRED_EVENT } from "../api/axios";
import ENDPOINTS from "../tools/Endpoints";
import { AuthToast, LogoutDialog } from "../components/AuthPopup";

export default function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [permissions, setPermissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loggingOut, setLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");
    const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
    const [notice, setNotice] = useState(null);
    const logoutPending = useRef(false);

    const dismissNotice = useCallback(() => setNotice(null), []);
    const dismissLogoutError = useCallback(() => setLogoutError(""), []);

    const clearSession = useCallback(() => {
        sessionStorage.removeItem("platelio_token");
        setUser(null);
        setPermissions([]);
        setLogoutError("");
        setLogoutDialogOpen(false);
    }, []);

    useEffect(() => {
        let active = true;
        const controller = new AbortController();

        function onExpired() {
            clearSession();
            // Une réponse 401 pendant le logout sera traitée par logout().
            if (!logoutPending.current) {
                setNotice({
                    kind: "info",
                    title: "Session terminée",
                    message: "Votre session n’est plus valide. Veuillez vous reconnecter.",
                });
            }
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
        setNotice(null);
        try {
            const response = await api.post(ENDPOINTS.AUTH.LOGIN, formData);
            const { token, profil, permissions: returnedPermissions } = response.data;

            // Le backend a déjà créé la session et vérifié le compte.
            sessionStorage.setItem("platelio_token", token);
            setUser(profil);
            setPermissions(returnedPermissions || []);
            setLogoutError("");
            setLogoutDialogOpen(false);
            setNotice({
                kind: "success",
                title: "Connexion réussie",
                message: profil.prenom ? `Bienvenue, ${profil.prenom} !` : "Bienvenue dans votre espace de travail.",
            });
            return profil;
        } catch (error) {
            const message = error.response?.data?.message;
            setNotice({
                kind: "error",
                title: "Connexion impossible",
                message: typeof message === "string" && message
                    ? message : "Impossible de se connecter au serveur.",
            });
            throw error;
        }
    }

    function requestLogout() {
        if (!user || logoutPending.current) return;
        setNotice(null);
        setLogoutError("");
        setLogoutDialogOpen(true);
    }

    function closeLogoutDialog() {
        if (logoutPending.current) return;
        setLogoutDialogOpen(false);
        setLogoutError("");
    }

    function finishLogout(token) {
        const currentToken = sessionStorage.getItem("platelio_token");
        // Ne pas déconnecter un compte qui vient de se reconnecter pendant la requête.
        if (currentToken && currentToken !== token) return;

        clearSession();
        setNotice({
            kind: "success",
            title: "Déconnexion réussie",
            message: "Vous êtes déconnecté de cet appareil.",
        });
    }

    // Appel direct après confirmation (également utilisé par SessionManager).
    async function logout() {
        if (logoutPending.current) return false;

        const token = sessionStorage.getItem("platelio_token");
        if (!token) {
            finishLogout(null);
            return true;
        }

        logoutPending.current = true;
        setLoggingOut(true);
        setNotice(null);
        setLogoutError("");

        try {
            await api.post(ENDPOINTS.AUTH.LOGOUT);
            finishLogout(token);
            return true;
        } catch (error) {
            // 401 : la session est déjà invalide côté serveur.
            if (error.response?.status === 401) {
                finishLogout(token);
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
            user, permissions, loading, loggingOut, login, logout, requestLogout,
            isAuthenticated: Boolean(user)
        }}>
            {children}
            {logoutDialogOpen && (
                <LogoutDialog
                    busy={loggingOut}
                    error={logoutError}
                    onClose={closeLogoutDialog}
                    onConfirm={logout}
                />
            )}
            {!logoutDialogOpen && logoutError ? (
                <AuthToast
                    notice={{ kind: "error", title: "Déconnexion impossible", message: logoutError }}
                    onDismiss={dismissLogoutError}
                    onRetry={logout}
                    busy={loggingOut}
                />
            ) : !logoutDialogOpen && notice && (
                <AuthToast notice={notice} onDismiss={dismissNotice} />
            )}
        </AuthContext.Provider>
    );
}
