// Partage la session du personnel entre les interfaces protégées.
import { useCallback, useEffect, useRef, useState } from "react";
import { AuthContext } from "./AuthContext";
import api, { SESSION_EXPIRED_EVENT } from "../api/axios";
import {
  getStaffToken,
  saveStaffToken,
  clearStaffToken,
  restoreStaffToken,
  subscribeStaffSession,
  withStaffLoginLock,
} from "../api/staffSession";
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
  const loginPending = useRef(false);

  const dismissNotice = useCallback(() => setNotice(null), []);
  const dismissLogoutError = useCallback(() => setLogoutError(""), []);

  // Mise à jour de React, indépendante du stockage et du serveur.
  const resetProfile = useCallback(() => {
    setUser(null);
    setPermissions([]);
    setLoading(false);
    setLogoutError("");
    setLogoutDialogOpen(false);
  }, []);

  function applyProfile(data) {
    setUser(data.profil);
    setPermissions(data.permissions || []);
    setLogoutError("");
    setLogoutDialogOpen(false);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    let controller;

    function stopRequest() {
      controller?.abort();
    }

    function onExpired() {
      stopRequest();
      resetProfile();
      if (!logoutPending.current) {
        setNotice({
          kind: "info",
          title: "Session terminée",
          message: "Votre session n’est plus valide. Veuillez vous reconnecter.",
        });
      }
    }

    async function fetchUser() {
      stopRequest();
      const request = new AbortController();
      controller = request;

      try {
        // Lit le JWT partagé, puis vérifie la session auprès du serveur.
        const token = await restoreStaffToken();
        if (!active || request.signal.aborted) return;

        if (!token) {
          resetProfile();
          return;
        }

        const { data } = await api.get(ENDPOINTS.AUTH.ME, {
          signal: request.signal,
        });

        if (
          !active ||
          request.signal.aborted ||
          token !== getStaffToken()
        )
          return;

        setUser(data.profil);
        setPermissions(data.permissions || []);
        setNotice(null);
        setLoading(false);
      } catch (error) {
        if (!active || request.signal.aborted) return;
        resetProfile();
        // Une panne réseau ne supprime pas un JWT encore valide.
        if (error.response?.status !== 401) {
          setNotice({
            kind: "error",
            title: "Vérification impossible",
            message: "Vérifiez votre connexion au serveur puis réessayez.",
          });
        }
      }
    }

    // Connexion et déconnexion dans les autres onglets du même navigateur.
    const unsubscribe = subscribeStaffSession((isActive) => {
      stopRequest();
      resetProfile();
      if (isActive) {
        setLoading(true);
        fetchUser();
      } else {
        setNotice({
          kind: "info",
          title: "Session terminée",
          message: "La session a été terminée dans un autre onglet.",
        });
      }
    });

    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    fetchUser();

    return () => {
      active = false;
      stopRequest();
      unsubscribe();
      window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
    };
  }, [resetProfile]);

  async function login(formData) {
    if (loginPending.current) return;
    loginPending.current = true;
    setNotice(null);

    try {
      return await withStaffLoginLock(async () => {
        // Si un autre onglet vient de se connecter, réutiliser sa session.
        const existing = await restoreStaffToken();
        if (existing) {
          try {
            const { data } = await api.get(ENDPOINTS.AUTH.ME);
            if (existing === getStaffToken()) {
              applyProfile(data);
              return data.profil;
            }
          } catch (error) {
            if (error.response?.status !== 401) throw error;
          }
        }

        const { data } = await api.post(ENDPOINTS.AUTH.LOGIN, formData);
        const { token, profil } = data;
        if (typeof token !== "string" || !token || !profil)
          throw new Error("Réponse de connexion invalide");

        saveStaffToken(token);
        applyProfile(data);
        setNotice({
          kind: "success",
          title: "Connexion réussie",
          message: profil.prenom
            ? `Bienvenue, ${profil.prenom} !`
            : "Bienvenue dans votre espace de travail.",
        });
        return profil;
      });
    } catch (error) {
      const message = error.response?.data?.message;
      setNotice({
        kind: "error",
        title: "Connexion impossible",
        message:
          typeof message === "string" && message
            ? message
            : "Impossible de se connecter au serveur.",
      });
      throw error;
    } finally {
      loginPending.current = false;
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
    const current = getStaffToken();
    if (current && current !== token) return;

    // La suppression du JWT informe les autres onglets via storage.
    clearStaffToken(token);
    resetProfile();
    setNotice({
      kind: "success",
      title: "Déconnexion réussie",
      message: "Vous êtes déconnecté de tous les onglets de ce navigateur.",
    });
  }

  // La session est d'abord révoquée sur le serveur.
  async function logout() {
    if (logoutPending.current) return false;

    const token = getStaffToken();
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
      if (error.response?.status === 401) {
        finishLogout(token);
        return true;
      }
      if (getStaffToken() === token)
        setLogoutError(
          "Impossible de terminer la session sur le serveur. Vérifiez la connexion et réessayez.",
        );
      return false;
    } finally {
      logoutPending.current = false;
      setLoggingOut(false);
    }
  }

  async function refreshProfile(){
    try{
    const token=getStaffToken();
    const {data}=await api.get(ENDPOINTS.AUTH.ME);
    if(token===getStaffToken())applyProfile(data);
  }catch{/* L’intercepteur gère les sessions expirées. */}
  }
  return (
    <AuthContext.Provider
      value={{
        user,
        permissions,
        loading,
        loggingOut,
        login,
        logout,
        requestLogout,
        refreshProfile,
        isAuthenticated: Boolean(user),
      }}
    >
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
          notice={{
            kind: "error",
            title: "Déconnexion impossible",
            message: logoutError,
          }}
          onDismiss={dismissLogoutError}
          onRetry={logout}
          busy={loggingOut}
        />
      ) : (
        !logoutDialogOpen &&
        notice && <AuthToast notice={notice} onDismiss={dismissNotice} />
      )}
    </AuthContext.Provider>
  );
}
