/* eslint-disable react-refresh/only-export-components -- Exports partagés avec les écrans du tableau de bord. */
import { createContext, useContext, useState } from "react";
import { useLocation } from "react-router-dom";
import { ADMIN_ROUTES as A, STAFF_ROUTES as S } from "../../routers/routePaths";
import { ROLES } from "../../tools/roles";
import { adminItems } from "../admin/adminNavigation";

const Context = createContext(null);
const defaults = [A.PRODUCTS, A.TABLES, A.RESERVATIONS];
const chartPages = new Set([
  A.HOME,
  A.EMPLOYEES,
  A.STOCK,
  A.INCIDENTS,
  A.SUPPLIERS,
  A.REPORTS,
  A.CAISSE,
  A.STOCK_LOSSES,
  A.RENTABILITY,
  S.CAISSIER.CAISSE
]);
const available = new Set(adminItems.filter(i => i.to !== A.HOME).map(i => i.to));

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* preferences remain available for this session */ }
}

export function DashboardPreferences({ role, userId, children }) {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/$/, "");
  const key = 'platelio:dashboard:' + role + ':' + userId;
  const [favorites, setFavorites] = useState(() => {
    const saved = read(key + ':favorites', defaults);
    return Array.isArray(saved) ? [...new Set(saved.filter(p => available.has(p)))].slice(0, 3) : defaults;
  });
  const [hidden, setHidden] = useState(() => {
    const saved = read(key + ':charts', {});
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  });
  const [notice, setNotice] = useState("");
  const showCharts = !hidden[path];
  const canFavorite = role === ROLES.ADMIN && available.has(path);
  const canToggleCharts = chartPages.has(path);
  function toggleFavorite() {
    if (!canFavorite) return;
    if (!favorites.includes(path) && favorites.length >= 3) {
      setNotice("Trois accès rapides sont déjà épinglés. Retirez d’abord une étoile.");
      return;
    }
    const next = favorites.includes(path) ? favorites.filter(p => p !== path) : [...favorites, path];
    setFavorites(next);
    write(key + ':favorites', next);
    setNotice("");
  }
  function removeFavorite(p) {
    const next = favorites.filter(item => item !== p);
    setFavorites(next);
    write(key + ':favorites', next);
    setNotice("");
  }
  function toggleCharts() {
    const next = { ...hidden, [path]: showCharts };
    setHidden(next);
    write(key + ':charts', next);
  }
  const value = {
    favorites,
    path,
    notice,
    canFavorite,
    canToggleCharts,
    showCharts,
    toggleCharts,
    toggleFavorite,
    removeFavorite
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useDashboardPreferences() { return useContext(Context); }
