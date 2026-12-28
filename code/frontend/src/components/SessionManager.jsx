import DataExplorer from "../dashboards/shared/DataExplorer";
import { useEffect, useState } from "react";
import {
  Laptop,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  LogOut,
} from "lucide-react";
import { getSessions, getActivePersonnelSessions, revokeSession } from "../api/sessions";
import { roleLabel } from "../dashboards/admin/utils";
import { useAuth } from "../context/AuthContext";

const button =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-platelio-border-strong bg-white px-3 py-2 text-sm font-semibold transition hover:bg-platelio-cream/40 disabled:opacity-50";
const initialState = { loading: true, sessions: [], error: "" };

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function device(agent) {
  if (!agent) return "Appareil non identifié";
  if (/Edg\//i.test(agent)) return "Microsoft Edge";
  if (/OPR\//i.test(agent)) return "Opera";
  if (/Firefox\//i.test(agent)) return "Firefox";
  if (/Chrome\//i.test(agent)) return "Google Chrome";
  if (/Safari\//i.test(agent)) return "Safari";
  if (/PostmanRuntime/i.test(agent)) return "Postman";
  return "Autre appareil";
}

function errorMessage(error) {
  return (
    error.response?.data?.message ||
    (error.response
      ? "Impossible de traiter cette opération."
      : "Vérifiez la connexion au serveur.")
  );
}

export default function SessionManager({ employeeId = null, appearance = "default", allPersonnel = false }) {
  const { logout, loggingOut } = useAuth();
  const [state, setState] = useState(initialState);
  const [version, setVersion] = useState(0);
  const [confirmation, setConfirmation] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    (allPersonnel ? getActivePersonnelSessions(controller.signal) : getSessions(employeeId, controller.signal))
      .then((sessions) => {
        if (!controller.signal.aborted)
          setState({ loading: false, sessions, error: "" });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({
            loading: false,
            sessions: [],
            error: errorMessage(error),
          });
      });
    return () => controller.abort();
  }, [allPersonnel, version, allPersonnel ? null : employeeId]);

  const sessions = allPersonnel && employeeId != null ? state.sessions.filter(s => String(s.employeId) === String(employeeId)) : state.sessions;

  useEffect(() => { setConfirmation(null); }, [employeeId]);

  function refresh() {
    setConfirmation(null);
    setState(initialState);
    setVersion((v) => v + 1);
  }

  async function confirmRevocation() {
    if (!confirmation || busy) return;
    setBusy(true);
    setActionError("");
    try {
      if (confirmation.courante) {
        const success = await logout();
        if (!success)
          setActionError("La session n’a pas pu être terminée. Réessayez.");
        return;
      }
      await revokeSession(confirmation.id, allPersonnel ? confirmation.employeId : employeeId);
      refresh();
    } catch (error) {
      setActionError(errorMessage(error));
      if (error.response?.status === 404) refresh();
    } finally {
      setBusy(false);
      setConfirmation(null);
    }
  }

  return (
    <section
      className={`min-w-0 overflow-hidden border border-platelio-panel bg-white ${appearance === "admin" ? "rounded-[24px] shadow-admin" : "rounded-2xl"}`}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b border-platelio-border p-5"
      >
        <div>
          <h2 className="font-semibold text-platelio-dark">Sessions actives</h2>
          {!state.loading && !state.error && (
            <p className="mt-1 text-sm text-platelio-muted">
              {sessions.length} session(s)
            </p>
          )}
        </div>
        <button
          type="button"
          className={button}
          onClick={refresh}
          disabled={busy || state.loading}
        >
          <RefreshCw size={16} /> Actualiser
        </button>
      </div>
      {actionError && (
        <p
          role="alert"
          className="mx-5 mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800"
        >
          {actionError}
        </p>
      )}
      {state.loading ? (
        <div
          role="status"
          className="flex items-center justify-center gap-3 p-14 text-sm text-platelio-muted"
        >
          <LoaderCircle
            className="animate-spin text-platelio-primary"
            size={20}
          />{" "}
          Chargement…
        </div>
      ) : state.error ? (
        <div
          role="alert"
          className="m-5 rounded-xl bg-red-50 p-4 text-sm text-red-800"
        >
          {state.error}
        </div>
      ) : sessions.length === 0 ? (
        <div className="flex flex-col items-center gap-3 p-12 text-center text-sm text-platelio-muted">
          <ShieldCheck size={32} className="text-platelio-primary" />
          Aucune session active.
        </div>
      ) : (
        <DataExplorer
          rows={sessions}
          searchValue={s=>[
          s.nom,
          roleLabel(s.role),
          device(s.userAgent),
          formatDate(s.dateCreation),
          formatDate(s.dateExpiration),
          s.courante?"Cette session":""
        ]}
          placeholder={allPersonnel ? "Employé, rôle, appareil…" : "Appareil, connexion, expiration…"}
        >
          {visible => <ul className="divide-y divide-platelio-border">
          {visible.map((session) => (
            <li
              key={session.id}
              className="flex flex-wrap items-center gap-4 p-5"
            >
              <div className="rounded-xl bg-platelio-cream p-3 text-platelio-primary">
                <Laptop size={24} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{device(session.userAgent)}</p>
                  {session.courante && (
                    <span
                      className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700"
                    >
                      Cette session
                    </span>
                  )}
                </div>
                {allPersonnel && <p className="mt-1 text-sm font-semibold">{session.nom} <span className="font-normal text-platelio-muted">· {roleLabel(session.role)}</span></p>}
                <p className="mt-1 text-sm text-platelio-muted">
                  Connexion : {formatDate(session.dateCreation)}
                </p>
                <p className="text-sm text-platelio-muted">
                  Expiration : {formatDate(session.dateExpiration)}
                </p>
              </div>
              <button
                type="button"
                className={`${button} text-platelio-primary`}
                disabled={busy || loggingOut}
                onClick={() => {
                  setActionError("");
                  setConfirmation(session);
                }}
              >
                <LogOut size={16} /> Terminer
              </button>
              {confirmation?.id === session.id && (
                <div
                  className="w-full rounded-xl border border-platelio-peach bg-platelio-background p-4"
                >
                  <p className="text-sm font-medium">
                    {session.courante
                      ? "Vous allez être déconnecté de cet appareil."
                      : "Cet appareil devra se reconnecter."}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy || loggingOut}
                      onClick={confirmRevocation}
                      className="rounded-xl bg-platelio-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      {busy ? "Déconnexion…" : "Confirmer"}
                    </button>
                    <button
                      type="button"
                      className={button}
                      disabled={busy}
                      onClick={() => setConfirmation(null)}
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>}
        </DataExplorer>
      )}
    </section>
  );
}
