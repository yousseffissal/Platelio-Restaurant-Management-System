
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
  SUPPLIERS: "/admin/fournisseurs",
  STOCK: "/admin/stock",
  INCIDENTS: "/admin/incidents",
  REPORTS: "/admin/rapports",
};


// Adresses des espaces employés, indépendantes de la configuration React Router.
export const STAFF_ROUTES = {
  SERVEUR: {
    HOME: "/employee/serveur",
    SESSIONS: "/employee/serveur/sessions",
  },
  CUISINIER: {
    HOME: "/employee/cuisinier",
    INCIDENTS: "/employee/cuisinier/incidents",
    SESSIONS: "/employee/cuisinier/sessions",
  },
  CAISSIER: {
    HOME: "/employee/caissier",
    SERVIES: "/employee/caissier/servies",
    REMISES: "/employee/caissier/remises-livreurs",
    ARCHIVES: "/employee/caissier/archives-commandes",
    CAISSE: "/employee/caissier/caisse",
    SESSIONS: "/employee/caissier/sessions",
  },
  LIVREUR: {
    HOME: "/employee/livreur",
    SESSIONS: "/employee/livreur/sessions",
  },
};

export const SUPPLIER_RESPONSE_ROUTE = "/fournisseur/reponse";
