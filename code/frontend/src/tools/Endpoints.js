// Centralise les chemins des routes HTTP utilisées par le frontend.
const API = "/api";

const ENDPOINTS = {
  CORE: {
    HEALTH: `${API}/sante`,
    DEMO_ME: `${API}/demo/moi`,
  },

  RESTAURANT: {
    PUBLIC: `${API}/restaurant/parametres`,
    UPDATE: `${API}/admin/restaurant/parametres`,
    CODE_REMBOURSEMENT: `${API}/admin/restaurant/code-remboursement`
  },
  AUTH: {
    LOGIN: `${API}/auth/login`,
    ME: `${API}/auth/me`,
    LOGOUT: `${API}/auth/logout`,
    SESSIONS: `${API}/auth/sessions`,
    REVOKE_SESSION: (id) => `${API}/auth/sessions/${id}`,
  },

  // Authentification du portail client (indépendante de AUTH).
  CLIENT_AUTH: {
    REGISTER: `${API}/client/auth/register`,
    LOGIN: `${API}/client/auth/login`,
    ME: `${API}/client/auth/me`,
    LOGOUT: `${API}/client/auth/logout`,
  },

  CLIENT_ORDERS: {
    GET_ALL: `${API}/client/commandes`,
    CREATE: `${API}/client/commandes`,
    GET_ONE: (id) => `${API}/client/commandes/${id}`,
  },

  CLIENT_PREFERENCES: {
    FAVORIS: `${API}/client/favoris`,
    FAVORI: (id) => `${API}/client/favoris/${id}`,
    EVALUATIONS: `${API}/client/evaluations`,
    EVALUATION: (id) => `${API}/client/evaluations/${id}`,
  },

  EMPLOYES: {
    GET_ALL: `${API}/employes`,

    GET_ONE: (id) => `${API}/employes/${id}`,

    CREATE: `${API}/employes`,

    UPDATE: (id) => `${API}/employes/${id}`,

    ACTIVATION: (id) => `${API}/employes/${id}/activation`,

    ALL_SESSIONS: `${API}/admin/sessions`,
    SESSIONS: (id) => `${API}/employes/${id}/sessions`,
    REVOKE_SESSION: (id, sessionId) =>
      `${API}/employes/${id}/sessions/${sessionId}`,
  },

  PLANNING: {
    GET_ALL: `${API}/planning`,

    MY_PLANNING: `${API}/planning/mon-planning`,

    CREATE: `${API}/planning`,

    UPDATE: (id) => `${API}/planning/${id}`,

    DELETE: (id) => `${API}/planning/${id}`,
  },

  // Routes de gestion des clients et de la salle.
  CLIENTS: {
    GET_ALL: `${API}/clients`,
    GET_ONE: (id) => `${API}/clients/${id}`,
    CREATE: `${API}/clients`,
    UPDATE: (id) => `${API}/clients/${id}`,
    NOTIFICATIONS: (id) => `${API}/clients/${id}/notifications`,
  },

  TABLES: {
    GET_ALL: `${API}/tables`,
    CREATE: `${API}/tables`,
    DISPONIBLES: `${API}/tables/disponibles`,
    STATUT: (id) => `${API}/tables/${id}/statut`,
  },

  RESERVATIONS: {
    GET_ALL: `${API}/reservations`,
    CREATE: `${API}/reservations`,
    CONFIRMER: (id) => `${API}/reservations/${id}/confirmer`,
    ANNULER: (id) => `${API}/reservations/${id}/annuler`,
    HONORER: (id) => `${API}/reservations/${id}/honorer`,
    NON_HONOREE: (id) => `${API}/reservations/${id}/non-honoree`,
    TABLE: (id) => `${API}/reservations/${id}/table`,
  },

  PROMOTIONS_GLOBALES: {
    GET_ALL: `${API}/promotions/globales`,
    CREATE: `${API}/promotions/globales`,
    UPDATE: (id) => `${API}/promotions/globales/${id}`,
  },

  CATALOGUE: {
    TENDANCES: `${API}/catalogue/tendances`,
    NOUVEAUTES: `${API}/catalogue/nouveautes`,
    TYPES: `${API}/catalogue/types`,
    CATEGORIES: `${API}/catalogue/categories`,
    GET_ALL: `${API}/catalogue/produits`,
    GET_ONE: (id) => `${API}/catalogue/produits/${id}`,
  },

  CATEGORIES: {
    GET_ALL: `${API}/categories`,
    GET_ONE: (id) => `${API}/categories/${id}`,
    CREATE: `${API}/categories`,
    UPDATE: (id) => `${API}/categories/${id}`,
    ACTIVATION: (id) => `${API}/categories/${id}/activation`,
  },

  MEDIA: {
    PRODUCT_IMAGE_PREFIX: "/uploads/produits/",
  },

  PRODUITS: {
    GET_ALL: `${API}/produits`,
    GET_ONE: (id) => `${API}/produits/${id}`,
    CREATE: `${API}/produits`,
    UPDATE: (id) => `${API}/produits/${id}`,
    DISPONIBILITE: (id) => `${API}/produits/${id}/disponibilite`,
    IMAGE: (id) => `${API}/produits/${id}/image`,
  },

  COMMANDES: {
    GET_ALL: `${API}/commandes`,
    GET_ONE: (id) => `${API}/commandes/${id}`,
    SUIVI: (id) => `${API}/commandes/${id}/suivi`,
    CREATE: `${API}/commandes`,
    STATUT: (id) => `${API}/commandes/${id}/statut`,
    ANNULER: (id) => `${API}/commandes/${id}/annuler`,
  },

  CAISSE: {
    LIVREURS: `${API}/caisse/livreurs`,
    REMISE: (id) => `${API}/caisse/livreurs/${id}`,
    ENCAISSER_LIVREUR: (id) => `${API}/caisse/livreurs/${id}/encaisser`,
    ENCAISSER_COMMANDE: (id) => `${API}/caisse/commandes/${id}/encaisser`,
    JOURS: `${API}/caisse/jours`,
    JOUR: `${API}/caisse/jour`,
  },

  FACTURES: {
    GET_ALL: `${API}/factures`,
    GET_ONE: (id) => `${API}/factures/${id}`,
    BY_COMMANDE: (id) => `${API}/factures/commande/${id}`,
    PDF: (id) => `${API}/factures/${id}/pdf`,
    PROMOTION: (id) => `${API}/factures/${id}/promotion`,
    REMBOURSEMENTS: (id) => `${API}/factures/${id}/remboursements`,
    PAIEMENTS: (id) => `${API}/factures/${id}/paiements`,
  },

  PAIEMENTS: {
    REMBOURSEMENT: (id) => `${API}/paiements/${id}/remboursement`,
  },

  STOCK: { INGREDIENTS: `${API}/ingredients`, LOTS: `${API}/lots`, MOUVEMENTS: `${API}/stock/mouvements`,
    SUIVI_LOTS: `${API}/stock/suivi/lots`, CONTROLE: `${API}/stock/controle`, CONTROLES: `${API}/stock/controles`,
    RETRAIT: id => `${API}/stock/lots/${id}/retrait-peremption`, VALORISATION: id => `${API}/stock/lots/${id}/valorisation`, PERTES: `${API}/stock/pertes` },
  FINANCE: {
    CHARGES: `${API}/finance/charges`,
    ANNULER: id => `${API}/finance/charges/${id}/annuler`,
    BILAN: `${API}/finance/bilan`
  },
  CUISINE: {
    FILE: `${API}/cuisine/file`,
    DEMARRER: (id) => `${API}/cuisine/lignes/${id}/demarrer`,
    TERMINER: (id) => `${API}/cuisine/lignes/${id}/terminer`,
    PRELEVEMENTS: id => `${API}/cuisine/lignes/${id}/prelevements`,
    POSTES: {
      GET_ALL: `${API}/cuisine/postes`,
      CREATE: `${API}/cuisine/postes`,
      UPDATE: (id) => `${API}/cuisine/postes/${id}`,
      DELETE: (id) => `${API}/cuisine/postes/${id}`,
    },
    INCIDENTS: {
      GET_ALL: `${API}/cuisine/incidents`,
      CREATE: `${API}/cuisine/incidents`,
      RESOLUTION: (id) => `${API}/cuisine/incidents/${id}/resolution`,
    },
  },

  LIVRAISONS: {
    GET_ALL: `${API}/livraisons`,
    MES_LIVRAISONS: `${API}/livraisons/mes-livraisons`,
    GET_ONE: (id) => `${API}/livraisons/${id}`,
    CREATE: `${API}/livraisons`,
    ASSIGNER: (id) => `${API}/livraisons/${id}/assigner`,
    STATUT: (id) => `${API}/livraisons/${id}/statut`,
  },

  JOURNAL: {
    GET_ALL: `${API}/journal`,
  },

  FOURNISSEURS: {
  CONSULTER_REPONSE: "/api/fournisseurs/reponse/consulter",
  REPONSE: "/api/fournisseurs/reponse",
  GET_ALL: "/api/fournisseurs",
  CREATE: "/api/fournisseurs",
  UPDATE: (id) => `/api/fournisseurs/${id}`,
},
COMMANDES_FOURNISSEURS: {
  GET_ALL: "/api/commandes-fournisseurs",
  CREATE: "/api/commandes-fournisseurs",
  SUGGESTIONS: "/api/commandes-fournisseurs/suggestions",
  DETAIL: (id) => `/api/commandes-fournisseurs/${id}`,
  STATUT: (id) => `/api/commandes-fournisseurs/${id}/statut`,
  RECEPTION: (id) => `/api/commandes-fournisseurs/${id}/reception`,
  ENVOI: (id) => `/api/commandes-fournisseurs/${id}/envoi`,
},
REPORTING: {
  VENTES_PRODUITS: "/api/reporting/ventes/produits",
  VENTES_CATEGORIES: "/api/reporting/ventes/categories",
  COMMANDES_MODES: "/api/reporting/commandes/modes",
  PAIEMENTS_MODES: "/api/reporting/paiements/modes",
  TOP_PRODUITS: "/api/reporting/produits/top",
  FLOP_PRODUITS: "/api/reporting/produits/flop",
  ACTIVITE_PERIODES: "/api/reporting/activite/periodes",
  CONSOMMATION_INGREDIENTS: "/api/reporting/ingredients/consommation",
  PERFORMANCES_EMPLOYES: "/api/reporting/employes/performances",
  DELAI_PREPARATION: "/api/reporting/delais/preparation",
  DELAI_LIVRAISON: "/api/reporting/delais/livraison",
  TAUX_ANNULATION: "/api/reporting/commandes/taux-annulation",
  DEPENSES_APPROVISIONNEMENT: "/api/reporting/approvisionnement/depenses",
  MARGES: "/api/reporting/marges",
},
};

export default ENDPOINTS;
