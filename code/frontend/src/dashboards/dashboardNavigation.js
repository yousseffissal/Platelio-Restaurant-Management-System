import {
  CalendarCheck,
  CalendarDays,
  Archive,
  FileText,
  Wallet,
  ClipboardCheck,
  AlertTriangle,
  ChefHat,
  Laptop,
  LayoutGrid,
  PlusCircle,
  ShoppingBag,
  Truck,
  UtensilsCrossed,
  Package,
} from "lucide-react";
import { ADMIN_ROUTES, STAFF_ROUTES } from "../routers/routePaths";
import { ROLES } from "../tools/roles";
import { adminNavigation } from "./admin/adminNavigation";

function employeeSpace(routes, title, groupLabel, items) {
  return {
    home: routes.HOME,
    title,
    navigation: [
      { label: groupLabel, items },
      { label: "Personnel", items: [{to:routes.HOME+"/compte",label:"Mon compte",icon:Laptop,end:true},{
        to: routes.PLANNING,
        label: "Mon planning",
        icon: CalendarDays,
        end: true
      }] },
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
    { to: S.SERVEUR.RESERVATIONS, label: "Accueil des réservations", icon: CalendarCheck, end: true },
    { to: S.SERVEUR.TABLES, label: "Plan de salle", icon: LayoutGrid, end: true },
    { to: S.SERVEUR.NEW_ORDER, label: "Nouvelle commande", icon: PlusCircle, end: true },
    { to: S.SERVEUR.HOME, label: "Commandes en salle", icon: UtensilsCrossed, end: true },
  ]),
  [ROLES.CUISINIER]: employeeSpace(S.CUISINIER, "Espace cuisine", "Cuisine", [
    { to: S.CUISINIER.STOCK, label: "Stock et FEFO", icon: Package, end: true },
    { to: S.CUISINIER.HOME, label: "File de préparation", icon: ChefHat, end: true },
    { to: S.CUISINIER.INCIDENTS, label: "Incidents", icon: AlertTriangle, end: true },
  ]),
  [ROLES.CAISSIER]: employeeSpace(S.CAISSIER, "Espace caisse", "Caisse", [
    { to: S.CAISSIER.RESERVATIONS, label: "Réservations", icon: CalendarCheck, end: true },
    { to: S.CAISSIER.HOME, label: "Commandes en cours", icon: ShoppingBag, end: true },
    { to: S.CAISSIER.SERVIES, label: "Commandes servies", icon: ClipboardCheck, end: true },
    { to: S.CAISSIER.REMISES, label: "Remises des livreurs", icon: Truck, end: true },
    { to: S.CAISSIER.FACTURES, label: "Factures", icon: FileText, end: true },
    { to: S.CAISSIER.ARCHIVES, label: "Archives des commandes", icon: Archive, end: true },
    { to: S.CAISSIER.CAISSE, label: "Caisse et recettes", icon: Wallet, end: true },
  ]),
  [ROLES.LIVREUR]: employeeSpace(S.LIVREUR, "Espace livraison", "Livraison", [
    { to: S.LIVREUR.HOME, label: "Mes livraisons", icon: Truck, end: true },
  ]),
};
