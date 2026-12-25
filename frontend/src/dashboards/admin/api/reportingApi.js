import api from "../../../api/axios";
import ENDPOINTS from "../../../tools/Endpoints";

export const REPORTING_ENDPOINTS = {
  ventesProduits:
    ENDPOINTS.REPORTING?.VENTES_PRODUITS ?? "/api/reporting/ventes/produits",
  ventesCategories:
    ENDPOINTS.REPORTING?.VENTES_CATEGORIES ??
    "/api/reporting/ventes/categories",
  commandesModes:
    ENDPOINTS.REPORTING?.COMMANDES_MODES ?? "/api/reporting/commandes/modes",
  paiementsModes:
    ENDPOINTS.REPORTING?.PAIEMENTS_MODES ?? "/api/reporting/paiements/modes",
  topProduits:
    ENDPOINTS.REPORTING?.TOP_PRODUITS ?? "/api/reporting/produits/top",
  flopProduits:
    ENDPOINTS.REPORTING?.FLOP_PRODUITS ?? "/api/reporting/produits/flop",
  activitePeriodes:
    ENDPOINTS.REPORTING?.ACTIVITE_PERIODES ??
    "/api/reporting/activite/periodes",
  consommationIngredients:
    ENDPOINTS.REPORTING?.CONSOMMATION_INGREDIENTS ??
    "/api/reporting/ingredients/consommation",
  performancesEmployes:
    ENDPOINTS.REPORTING?.PERFORMANCES_EMPLOYES ??
    "/api/reporting/employes/performances",
  delaiPreparation:
    ENDPOINTS.REPORTING?.DELAI_PREPARATION ??
    "/api/reporting/delais/preparation",
  delaiLivraison:
    ENDPOINTS.REPORTING?.DELAI_LIVRAISON ?? "/api/reporting/delais/livraison",
  tauxAnnulation:
    ENDPOINTS.REPORTING?.TAUX_ANNULATION ??
    "/api/reporting/commandes/taux-annulation",
  depensesApprovisionnement:
    ENDPOINTS.REPORTING?.DEPENSES_APPROVISIONNEMENT ??
    "/api/reporting/approvisionnement/depenses",
  marges: ENDPOINTS.REPORTING?.MARGES ?? "/api/reporting/marges",
};

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  );
}

export async function getRapport(key, params = {}, signal) {
  const url = REPORTING_ENDPOINTS[key];
  if (!url) {
    throw new Error(`Rapport inconnu : ${key}`);
  }
  const { data } = await api.get(url, {
    params: cleanParams(params),
    signal,
  });
  return data;
}