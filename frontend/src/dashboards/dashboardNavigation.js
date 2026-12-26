import { CalendarDays, Archive, Wallet, ClipboardCheck, AlertTriangle, ChefHat, Laptop, ShoppingBag, Truck, UtensilsCrossed, Package } from "lucide-react";
import { ADMIN_ROUTES, STAFF_ROUTES } from "../routers/routePaths";
import { ROLES } from "../tools/roles";
import { adminNavigation } from "./admin/adminNavigation";

function employeeSpace(routes, title, groupLabel, items) {
  return {
    home: routes.HOME,
    title,
    navigation: [
      { label: groupLabel, items },
      { label: "Personnel", items: [{ to: routes.PLANNING, label: "Mon planning", icon: CalendarDays, end: true }] },
      {
        label: "Sécurité",
        items: [{ to: routes.SESSIONS, label: "Mes sessions", icon: Laptop, end: true }],
      },
    ],
  };
}

const S = STAFF_ROUTES;

export const dashboardNavigation = {
  [ROLES.ADMIN]: {
    home: ADMIN_ROUTES.HOME,
    title: "Administration",
    footer: "Espace responsable",
    navigation: adminNavigation,
  },
  [ROLES.SERVEUR]: employeeSpace(S.SERVEUR, "Espace serveur", "Service en salle", [
    { to: S.SERVEUR.HOME, label: "Commandes en salle", icon: UtensilsCrossed, end: true },
  ]),
  [ROLES.CUISINIER]: employeeSpace(S.CUISINIER, "Espace cuisine", "Cuisine", [
    { to: S.CUISINIER.HOME, label: "File de préparation", icon: ChefHat, end: true },
    { to: S.CUISINIER.INCIDENTS, label: "Incidents", icon: AlertTriangle, end: true },
    { to: S.CUISINIER.STOCK, label: "Stock et FEFO", icon: Package, end: true },
  ]),
  [ROLES.CAISSIER]: employeeSpace(S.CAISSIER, "Espace caisse", "Caisse", [
    { to: S.CAISSIER.HOME, label: "Commandes en cours", icon: ShoppingBag, end: true },
    { to: S.CAISSIER.SERVIES, label: "Commandes servies", icon: ClipboardCheck, end: true },
    { to: S.CAISSIER.REMISES, label: "Remises des livreurs", icon: Truck, end: true },
    { to: S.CAISSIER.ARCHIVES, label: "Archives des commandes", icon: Archive, end: true },
    { to: S.CAISSIER.CAISSE, label: "Caisse et recettes", icon: Wallet, end: true },
  ]),
  [ROLES.LIVREUR]: employeeSpace(S.LIVREUR, "Espace livraison", "Livraison", [
    { to: S.LIVREUR.HOME, label: "Mes livraisons", icon: Truck, end: true },
  ]),
};
