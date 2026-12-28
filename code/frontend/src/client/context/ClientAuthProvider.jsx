// Partage la session et les actions d’authentification du client.
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ClientAuthToast,
  ClientLogoutDialog,
} from "../components/ClientAuthFeedback";
import { clientAuthApi, clientError, CLIENT_TOKEN_KEY } from "../api/clientApi";
import { useDispatch } from "react-redux";
import { clearCart } from "../../store/cartSlice";
import { clearClientPreferences, loadClientPreferences } from "../../store/clientPreferencesSlice";
import { ClientAuthContext } from "./ClientAuthContext";

function readToken() {
  return sessionStorage.getItem(CLIENT_TOKEN_KEY);
}

function validProfile(profile) {
  return (
    profile?.role === "CLIENT" &&
    Number.isSafeInteger(profile.id) &&
    profile.id > 0
  );
}

export default function ClientAuthProvider({ children }) {
  const dispatch = useDispatch();
  // Ne jamais transférer les sélections d’un client à un autre.
  const clearSelections = useCallback(() => {
    dispatch(clearCart());
    dispatch(clearClientPreferences());
  }, [dispatch]);
  const [session, setSession] = useState(() => ({
    profile: null,
    loading: Boolean(readToken()),
    error: "",
  }));
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState(null);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const operation = useRef(false);

  const dismissNotice = useCallback(() => setNotice(null), []);
  const retry = useCallback(() => {
    setSession({ profile: null, loading: Boolean(readToken()), error: "" });
    setRevision((value) => value + 1);
  }, []);

  useEffect(() => {
    const token = readToken();
    if (!token) {
      clearSelections();
      return;
    }
    const controller = new AbortController();
    clientAuthApi
      .me(token, controller.signal)
      .then((profile) => {
        if (controller.signal.aborted || readToken() !== token) return;
        if (!validProfile(profile)) throw new Error("Profil client invalide");
        setSession({ profile, loading: false, error: "" });
      })
      .catch((error) => {
        if (controller.signal.aborted || readToken() !== token) return;
        if ([401, 403].includes(error.response?.status)) {
          clearSelections();
          sessionStorage.removeItem(CLIENT_TOKEN_KEY);
          setSession({ profile: null, loading: false, error: "" });
          setNotice({
            kind: "info",
            title: "Session terminée",
            message: "Reconnectez-vous à votre espace client.",
          });
        } else {
          // Une panne réseau ne révoque pas la session côté serveur.
          setSession({
            profile: null,
            loading: false,
            error: clientError(error),
          });
        }
      });
    return () => controller.abort();
  }, [revision, clearSelections]);

  // Recharge les préférences persistantes dès que le compte a été authentifié.
  const clientId = session.profile?.id;
  useEffect(() => {
    if (clientId) dispatch(loadClientPreferences());
  }, [clientId, dispatch]);

  async function login(form) {
    if (operation.current) return false;
    operation.current = true;
    try {
      const result = await clientAuthApi.login(form);
      if (!result?.token || !validProfile(result.profil))
        throw new Error("Réponse de connexion invalide");
      clearSelections();
      sessionStorage.setItem(CLIENT_TOKEN_KEY, result.token);
      setSession({ profile: result.profil, loading: false, error: "" });
      setNotice({
        kind: "success",
        title: "Bienvenue !",
        message: `Heureux de vous retrouver, ${result.profil.prenom}.`,
      });
      return true;
    } finally {
      operation.current = false;
    }
  }

  async function logout() {
    if (operation.current) return;
    operation.current = true;
    setLoggingOut(true);
    setLogoutError("");
    const token = readToken();
    try {
      if (token) {
        try {
          await clientAuthApi.logout(token);
        } catch (error) {
          if (error.response?.status !== 401) throw error;
        }
      }
      if (readToken() === token) {
        clearSelections();
        sessionStorage.removeItem(CLIENT_TOKEN_KEY);
        setSession({ profile: null, loading: false, error: "" });
      }
      setLogoutOpen(false);
      setNotice({
        kind: "success",
        title: "Vous êtes déconnecté",
        message: "À très bientôt chez Platelio.",
      });
    } catch (error) {
      setLogoutError(clientError(error));
    } finally {
      operation.current = false;
      setLoggingOut(false);
    }
  }

  return (
    <ClientAuthContext.Provider
      value={{
        ...session,
        login,
        retry,
        notify: setNotice,
        requestLogout: () => {
          setLogoutError("");
          setLogoutOpen(true);
        },
      }}
    >
      {children}
      {logoutOpen && (
        <ClientLogoutDialog
          busy={loggingOut}
          error={logoutError}
          onConfirm={logout}
          onClose={() => setLogoutOpen(false)}
        />
      )}
      {notice && <ClientAuthToast notice={notice} onDismiss={dismissNotice} />}
    </ClientAuthContext.Provider>
  );
}
