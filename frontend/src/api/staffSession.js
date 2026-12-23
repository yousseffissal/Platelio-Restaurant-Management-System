// Le JWT du personnel est partagé entre les onglets du même site.
const TOKEN_KEY = "platelio_token";

// Anciennes clés de la version sessionStorage / BroadcastChannel.
const OLD_TAB_VERSION = "platelio_staff_tab_version";
const OLD_SHARED_STATE = "platelio_staff_session_state";
const MIGRATION_KEY = "platelio_staff_storage_v2";

export function getStaffToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function clearLegacyTab() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(OLD_TAB_VERSION);
}

export function saveStaffToken(token) {
  // Le marqueur évite de restaurer une ancienne session après déconnexion.
  localStorage.setItem(MIGRATION_KEY, "1");
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.removeItem(OLD_SHARED_STATE);
  clearLegacyTab();
}

export function clearStaffToken(expectedToken) {
  // Une ancienne réponse 401 ne doit pas supprimer un nouveau jeton.
  if (!expectedToken || getStaffToken() !== expectedToken) return false;

  localStorage.setItem(MIGRATION_KEY, "1");
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(OLD_SHARED_STATE);
  clearLegacyTab();
  return true;
}

function previousState() {
  try {
    return JSON.parse(localStorage.getItem(OLD_SHARED_STATE));
  } catch {
    return null;
  }
}

export function restoreStaffToken() {
  const current = getStaffToken();

  // Une seule migration de l'ancien stockage, si la session est encore active.
  if (!current && !localStorage.getItem(MIGRATION_KEY)) {
    const previousToken = sessionStorage.getItem(TOKEN_KEY);
    const version = sessionStorage.getItem(OLD_TAB_VERSION);
    const state = previousState();

    if (
      previousToken &&
      ((!state && !version) ||
        (state?.active && state.version === version))
    ) {
      saveStaffToken(previousToken);
    }
  }

  if (getStaffToken()) {
    localStorage.setItem(MIGRATION_KEY, "1");
    localStorage.removeItem(OLD_SHARED_STATE);
  }
  clearLegacyTab();

  // Le profil et la validité sont ensuite vérifiés via /api/auth/me.
  return getStaffToken();
}

export function subscribeStaffSession(callback) {
  function onStorage(event) {
    // Seules les modifications du jeton du personnel nous intéressent.
    if (
      event.storageArea === localStorage &&
      (event.key === TOKEN_KEY || event.key === null)
    ) {
      clearLegacyTab();
      callback(Boolean(getStaffToken()));
    }
  }

  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

// Évite deux logins simultanés lorsque Web Locks est disponible.
export function withStaffLoginLock(callback) {
  return navigator.locks
    ? navigator.locks.request("platelio-staff-login", callback)
    : callback();
}
