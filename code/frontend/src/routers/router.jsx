/* eslint-disable react-refresh/only-export-components -- Ce fichier réunit la configuration et les URL, pas des composants réutilisables. */
import { lazy } from "react";
import { createBrowserRouter, Outlet, matchPath, Navigate } from "react-router-dom";
import { ROLES } from "../tools/roles";
import { ADMIN_ROUTES, STAFF_ROUTES, SUPPLIER_RESPONSE_ROUTE } from "./routePaths";
export { ADMIN_ROUTES };

// Toutes les URL de l'interface sont définies ici.
export const CLIENT_ROUTES = {
  HOME: "/client",
  TEAM: "/client/equipe",
  MENU: "/client/menu",
  SPECIAL: "/client/menu-special",
  PROMOTIONS: "/client/promotions",
  PRODUCT: (id) => `/client/menu/${id}`,
  CART: "/client/panier",
  FAVORITES: "/client/favoris",
  ORDERS: "/client/commandes",
  RESERVATIONS: "/client/reservations",
  LOGIN: "/client/login",
  REGISTER: "/client/register",
  ACCOUNT: "/client/compte",
};
export const STAFF_LOGIN = "/";
export const DASHBOARDS = {
  [ROLES.ADMIN]: ADMIN_ROUTES.HOME,
  [ROLES.SERVEUR]: STAFF_ROUTES.SERVEUR.HOME,
  [ROLES.CUISINIER]: STAFF_ROUTES.CUISINIER.HOME,
  [ROLES.CAISSIER]: STAFF_ROUTES.CAISSIER.HOME,
  [ROLES.LIVREUR]: STAFF_ROUTES.LIVREUR.HOME,
};
// Empêche une redirection de connexion vers un espace extérieur au client.
export function clientReturnPath(value) {
  if (typeof value !== "string") return CLIENT_ROUTES.ACCOUNT;
  const path = value.split("?")[0];
  const allowed = [
    CLIENT_ROUTES.HOME,
    CLIENT_ROUTES.MENU,
    CLIENT_ROUTES.SPECIAL,
    CLIENT_ROUTES.PROMOTIONS,
    CLIENT_ROUTES.CART,
    CLIENT_ROUTES.FAVORITES,
    CLIENT_ROUTES.ORDERS,
    CLIENT_ROUTES.ACCOUNT,
  ];
  if (
    allowed.includes(path) ||
    (matchPath(CLIENT_ROUTES.PRODUCT(":id"), path) &&
      /^\/client\/menu\/\d+$/.test(path))
  )
    return value;
  return CLIENT_ROUTES.ACCOUNT;
}

// Les pages sont chargées uniquement lorsque l'utilisateur y accède.
const Login = lazy(() => import("../pages/Login"));
const ErrorPage = lazy(() => import("../pages/ErrorPage"));
const AuthProvider = lazy(() => import("../context/AuthProvider"));
const PrivateRoute = lazy(() => import("../components/PrivateRoute"));
const RoleGuard = lazy(() => import("../components/RoleGuard"));

const AdminDashboard = lazy(
  () => import("../dashboards/admin/pages/AdminDashboard"),
);
const Overview = lazy(() => import("../dashboards/admin/pages/Overview"));
const Employees = lazy(() => import("../dashboards/admin/pages/Employees"));
const Planning = lazy(() => import("../dashboards/admin/pages/Planning"));
const Journal = lazy(() => import("../dashboards/admin/pages/Journal"));
const Sessions = lazy(() => import("../dashboards/admin/pages/Sessions"));
const Products = lazy(() => import("../dashboards/admin/pages/Products"));
const Categories = lazy(() => import("../dashboards/admin/pages/Categories"));
const Tables = lazy(() => import("../dashboards/admin/pages/Tables"));
const Reservations = lazy(() => import("../dashboards/admin/pages/Reservations"));
const ServeurDashboard = lazy(
  () => import("../dashboards/serveur/pages/ServeurDashboard"),
);
const CuisinierDashboard = lazy(
  () => import("../dashboards/cuisinier/pages/CuisinierDashboard"),
);
const CaissierDashboard = lazy(
  () => import("../dashboards/caissier/pages/CaissierDashboard"),
);
const LivreurDashboard = lazy(
  () => import("../dashboards/livreur/pages/LivreurDashboard"),
);

const StaffOrders = lazy(() => import("../orders/StaffOrders"));
const RemisesLivreurs = lazy(() => import("../caisse/RemisesLivreurs"));
const CaisseRecettes = lazy(() => import("../caisse/CaisseRecettes"));
const PromotionsGlobales = lazy(() => import("../dashboards/admin/pages/PromotionsGlobales"));
const Factures = lazy(() => import("../facturation/Factures"));
const MyAccount=lazy(()=>import("../dashboards/shared/pages/MyAccount"));
const RestaurantSettings=lazy(()=>import("../dashboards/admin/pages/RestaurantSettings"));
const MyPlanning = lazy(() => import("../dashboards/shared/pages/MyPlanning"));
const StaffSessions = lazy(() => import("../dashboards/shared/pages/StaffSessions"));
const FilePreparation = lazy(() => import("../dashboards/cuisinier/pages/FilePreparation"));
const Incidents = lazy(() => import("../dashboards/cuisinier/pages/Incidents"));

const ClientLayout = lazy(() => import("../client/components/ClientLayout"));
const ClientPrivateRoute = lazy(
  () => import("../client/components/ClientPrivateRoute"),
);
const ClientHome = lazy(() => import("../client/pages/ClientHome"));
const ClientMenu = lazy(() => import("../client/pages/ClientMenu"));
const ClientProduct = lazy(() => import("../client/pages/ClientProduct"));
const ClientCart = lazy(() => import("../client/pages/ClientCart"));
const ClientAuthPage = lazy(() => import("../client/pages/ClientAuthPage"));
const ClientAccount = lazy(() => import("../client/pages/ClientAccount"));
const ClientOrders = lazy(() => import("../client/pages/ClientOrders"));
const AdminOrders = lazy(() => import("../dashboards/admin/pages/AdminOrders"));
const ClientFavorites = lazy(() => import("../client/pages/ClientFavorites"));
const ClientErrorPage = lazy(() => import("../client/pages/ClientErrorPage"));
const Fournisseurs = lazy(
  () => import("../dashboards/admin/pages/Fournisseurs"),
);
const Stock = lazy(() => import("../dashboards/admin/pages/Stock"));
const StockOperations = lazy(() => import("../dashboards/shared/pages/StockOperations"));
const StockLosses = lazy(() => import("../dashboards/admin/pages/StockLosses"));
const Charges = lazy(() => import("../dashboards/admin/pages/Charges"));
const Rentability = lazy(() => import("../dashboards/admin/pages/Rentability"));
const PostesCuisine = lazy(() => import("../dashboards/admin/pages/PostesCuisine"));
const IncidentsAdmin = lazy(() => import("../dashboards/admin/pages/IncidentsAdmin"));
const NouvelleCommande = lazy(
  () => import("../dashboards/serveur/pages/NouvelleCommande"),
);
const Rapports = lazy(() => import("../dashboards/admin/pages/Rapports"));
const C = CLIENT_ROUTES;
const A = ADMIN_ROUTES;
const SupplierResponse = lazy(() => import("../fournisseur/SupplierResponse"));
const router = createBrowserRouter([
  { path: SUPPLIER_RESPONSE_ROUTE, element: <SupplierResponse /> },
  // Le catalogue est public ; le compte, le panier et les favoris sont privés.
  {
    path: C.HOME,
    element: <ClientLayout />,
    errorElement: <ClientErrorPage status={500} standalone />,
    children: [
      { index: true, element: <ClientHome /> },
      {path:C.TEAM,element:<div className="mx-auto min-h-[50vh] max-w-6xl p-8">
        <h1 className="text-3xl font-bold">Notre équipe</h1>
      </div>},
      { path: C.MENU, element: <ClientMenu key="menu" /> },
      { path: C.SPECIAL, element: <ClientMenu key="special" section="special" /> },
      { path: C.PROMOTIONS, element: <ClientMenu key="promotions" section="promotion" /> },
      { path: C.PRODUCT(":id"), element: <ClientProduct /> },
      { path: C.LOGIN, element: <ClientAuthPage key="client-login" /> },
      {
        path: C.REGISTER,
        element: <ClientAuthPage key="client-register" register />,
      },
      {
        element: <ClientPrivateRoute />,
        children: [
          { path: C.CART, element: <ClientCart /> },
          { path: C.FAVORITES, element: <ClientFavorites /> },
          { path: C.ORDERS, element: <ClientOrders /> },
          { path: C.RESERVATIONS, element: <Navigate to={C.HOME} replace /> },
          { path: C.ACCOUNT, element: <ClientAccount /> },
        ],
      },
      { path: "*", element: <ClientErrorPage status={404} /> },
    ],
  },
  // L'authentification du personnel est séparée de celle des clients.
  {
    element: (
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    ),
    children: [
      { path: STAFF_LOGIN, element: <Login /> },
      {
        element: <PrivateRoute />,
        children: [
          {
            path: A.HOME,
            element: (
              <RoleGuard allowedRoles={[ROLES.ADMIN]}>
                <AdminDashboard />
              </RoleGuard>
            ),
            children: [
              { index: true, element: <Overview /> },
              { path: A.EMPLOYEES, element: <Employees /> },
              { path: A.PLANNING, element: <Planning /> },
              { path: A.JOURNAL, element: <Journal /> },
              {path:"compte",element:<MyAccount/>},{path:"parametres",element:<RestaurantSettings/>},
              { path: A.SESSIONS, element: <Sessions /> },
              { path: A.PRODUCTS, element: <Products /> },
              { path: A.CATEGORIES, element: <Categories /> },
              { path: A.TABLES, element: <Tables /> },
              { path: A.RESERVATIONS, element: <Reservations /> },
              { path: A.ORDERS, element: <AdminOrders /> },
              { path: A.ARCHIVES, element: <StaffOrders key="admin-archives" role={ROLES.ADMIN} archive /> },
              { path: A.CAISSE, element: <CaisseRecettes /> },
              { path: A.FACTURES, element: <Factures /> },
              { path: A.PROMOTIONS, element: <PromotionsGlobales /> },
              { path: A.SUPPLIERS, element: <Fournisseurs /> },
              { path: A.REPORTS, element: <Rapports /> },
              { path: A.STOCK, element: <Stock key="inventory" section="ingredients" /> },
              { path: A.STOCK_LOTS, element: <Stock key="lots" section="lots" /> },
              { path: A.STOCK_MOVEMENTS, element: <Stock key="movements" section="mouvements" /> },
              { path: A.STOCK_CONTROL, element: <StockOperations key="control" mode="control" /> },
              { path: A.STOCK_ALERTS, element: <StockOperations key="alerts" mode="alerts" /> },
              { path: A.STOCK_LOSSES, element: <StockLosses /> },
              { path: A.CHARGES, element: <Charges /> },
              { path: A.RENTABILITY, element: <Rentability /> },
              { path: A.POSTES, element: <PostesCuisine /> },
              { path: A.INCIDENTS, element: <IncidentsAdmin /> },
              { path: "*", element: <ErrorPage status={404} /> },
            ],
          },
          {
            path: DASHBOARDS[ROLES.SERVEUR],
            element: (
              <RoleGuard allowedRoles={[ROLES.SERVEUR]}>
                <ServeurDashboard />
              </RoleGuard>
            ),
            children: [
              { index: true, element: <StaffOrders role={ROLES.SERVEUR} /> },
              { path: STAFF_ROUTES.SERVEUR.NEW_ORDER, element: <NouvelleCommande /> },
              {
                path: STAFF_ROUTES.SERVEUR.TABLES,
                element: (
                  <Tables
                    canCreate={false}
                    showActiveOrders
                    newOrderPath={STAFF_ROUTES.SERVEUR.NEW_ORDER}
                    ordersPath={STAFF_ROUTES.SERVEUR.HOME}
                  />
                ),
              },
              {
                path: STAFF_ROUTES.SERVEUR.RESERVATIONS,
                element: <Reservations role="SERVEUR" newOrderPath={STAFF_ROUTES.SERVEUR.NEW_ORDER} />,
              },
              { path: STAFF_ROUTES.SERVEUR.PLANNING, element: <MyPlanning /> },
              {path:"compte",element:<MyAccount/>},
              { path: STAFF_ROUTES.SERVEUR.SESSIONS, element: <StaffSessions /> },
              { path: "*", element: <ErrorPage status={404} /> },
            ],
          },
          
          {
            path: DASHBOARDS[ROLES.CUISINIER],
            element: (
              <RoleGuard allowedRoles={[ROLES.CUISINIER]}>
                <CuisinierDashboard />
              </RoleGuard>
            ),
            children: [
              { index: true, element: <FilePreparation /> },
              { path: STAFF_ROUTES.CUISINIER.INCIDENTS, element: <Incidents /> },
              { path: STAFF_ROUTES.CUISINIER.STOCK, element: <StockOperations key="cuisine" mode="cuisine" /> },
              { path: STAFF_ROUTES.CUISINIER.PLANNING, element: <MyPlanning /> },
              {path:"compte",element:<MyAccount/>},
              { path: STAFF_ROUTES.CUISINIER.SESSIONS, element: <StaffSessions /> },
              { path: "*", element: <ErrorPage status={404} /> },
            ],
          },
          {
            path: DASHBOARDS[ROLES.CAISSIER],
            element: (
              <RoleGuard allowedRoles={[ROLES.CAISSIER]}>
                <CaissierDashboard />
              </RoleGuard>
            ),
            children: [
              { index: true, element: <StaffOrders key="caissier-actives" role={ROLES.CAISSIER} /> },
              { path: STAFF_ROUTES.CAISSIER.RESERVATIONS, element: <Reservations role="CAISSIER" /> },
              { path: STAFF_ROUTES.CAISSIER.SERVIES, element: <StaffOrders key="caissier-servies" role={ROLES.CAISSIER} served /> },
              { path: STAFF_ROUTES.CAISSIER.REMISES, element: <RemisesLivreurs /> },
              { path: STAFF_ROUTES.CAISSIER.ARCHIVES, element: <StaffOrders key="caissier-archives" role={ROLES.CAISSIER} archive /> },
              { path: STAFF_ROUTES.CAISSIER.CAISSE, element: <CaisseRecettes /> },
              { path: STAFF_ROUTES.CAISSIER.FACTURES, element: <Factures /> },
              { path: STAFF_ROUTES.CAISSIER.PLANNING, element: <MyPlanning /> },
              {path:"compte",element:<MyAccount/>},
              { path: STAFF_ROUTES.CAISSIER.SESSIONS, element: <StaffSessions /> },
              { path: "*", element: <ErrorPage status={404} /> },
            ],
          },
          {
            path: DASHBOARDS[ROLES.LIVREUR],
            element: (
              <RoleGuard allowedRoles={[ROLES.LIVREUR]}>
                <LivreurDashboard />
              </RoleGuard>
            ),
            children: [
              { index: true, element: <StaffOrders role={ROLES.LIVREUR} /> },
              { path: STAFF_ROUTES.LIVREUR.PLANNING, element: <MyPlanning /> },
              {path:"compte",element:<MyAccount/>},
              { path: STAFF_ROUTES.LIVREUR.SESSIONS, element: <StaffSessions /> },
              { path: "*", element: <ErrorPage status={404} /> },
            ],
          },
        ],
      },
      { path: "*", element: <ErrorPage status={404} /> },
    ],
  },
]);
export default router;
