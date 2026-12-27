export const ADMIN_ROUTES = {
  HOME: "/admin",
  EMPLOYEES: "/admin/employes",
  PLANNING: "/admin/planning",
  JOURNAL: "/admin/journal",
  SESSIONS: "/admin/sessions",
  PRODUCTS: "/admin/produits",
  CATEGORIES: "/admin/categories",
  TABLES: "/admin/salle",
  RESERVATIONS: "/admin/reservations",
  ORDERS: "/admin/commandes",
  ARCHIVES: "/admin/archives-commandes",
  CAISSE: "/admin/caisse",
  FACTURES: "/admin/factures",
  PROMOTIONS: "/admin/promotions-globales",
  SUPPLIERS: "/admin/fournisseurs",
  STOCK: "/admin/stock",
  STOCK_LOTS: "/admin/stock/lots",
  STOCK_MOVEMENTS: "/admin/stock/mouvements",
  STOCK_CONTROL: "/admin/stock/controle",
  STOCK_ALERTS: "/admin/stock/peremptions",
  STOCK_LOSSES: "/admin/stock/pertes",
  CHARGES: "/admin/finance/charges",
  RENTABILITY: "/admin/finance/rentabilite",
  INCIDENTS: "/admin/incidents",
  REPORTS: "/admin/rapports",
};

// Adresses des espaces employés, indépendantes de la configuration React Router.
export const STAFF_ROUTES = {
  SERVEUR: {
    HOME: "/employee/serveur",
    NEW_ORDER: "/employee/serveur/nouvelle-commande",
    TABLES: "/employee/serveur/salle",
    RESERVATIONS: "/employee/serveur/reservations",
    PLANNING: "/employee/serveur/mon-planning",
    SESSIONS: "/employee/serveur/sessions",
  },
  CUISINIER: {
    HOME: "/employee/cuisinier",
    INCIDENTS: "/employee/cuisinier/incidents",
    STOCK: "/employee/cuisinier/stock",
    PLANNING: "/employee/cuisinier/mon-planning",
    SESSIONS: "/employee/cuisinier/sessions",
  },
  CAISSIER: {
    HOME: "/employee/caissier",
    SERVIES: "/employee/caissier/servies",
    REMISES: "/employee/caissier/remises-livreurs",
    ARCHIVES: "/employee/caissier/archives-commandes",
    CAISSE: "/employee/caissier/caisse",
    FACTURES: "/employee/caissier/factures",
    PLANNING: "/employee/caissier/mon-planning",
    SESSIONS: "/employee/caissier/sessions",
  },
  LIVREUR: {
    HOME: "/employee/livreur",
    PLANNING: "/employee/livreur/mon-planning",
    SESSIONS: "/employee/livreur/sessions",
  },
};

export const SUPPLIER_RESPONSE_ROUTE = "/fournisseur/reponse";
