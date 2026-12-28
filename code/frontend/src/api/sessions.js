import api from "./axios";
import ENDPOINTS from "../tools/Endpoints";

export async function getSessions(employeeId = null, signal) {
  const endpoint =
    employeeId == null
      ? ENDPOINTS.AUTH.SESSIONS
      : ENDPOINTS.EMPLOYES.SESSIONS(employeeId);
  const { data } = await api.get(endpoint, { signal });
  if (!Array.isArray(data)) throw new Error("Format des sessions inattendu.");
  return data;
}

export async function getActivePersonnelSessions(signal) {
  const { data } = await api.get(ENDPOINTS.EMPLOYES.ALL_SESSIONS, { signal });
  if (!Array.isArray(data)) throw new Error("Format des sessions inattendu.");
  return data.filter(session => session.statut === "ACTIVE");
}

export async function revokeSession(sessionId, employeeId = null) {
  const endpoint =
    employeeId == null
      ? ENDPOINTS.AUTH.REVOKE_SESSION(sessionId)
      : ENDPOINTS.EMPLOYES.REVOKE_SESSION(employeeId, sessionId);
  await api.delete(endpoint);
}
