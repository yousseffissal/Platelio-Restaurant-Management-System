
import { ADMIN_ROUTES as A } from "../../routers/routePaths";

import {
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  ChefHat,
  LayoutDashboard,
  LayoutGrid,
  UsersRound,
  Laptop,
  UtensilsCrossed,
  Tags,
  BadgePercent,
  ShoppingBag,
  Truck,
  BarChart3, Package, AlertTriangle, Archive, Wallet, Boxes, ArrowLeftRight, ClipboardCheck, TrendingDown, Receipt, FileText, ChartNoAxesCombined,
} from "lucide-react";

export const adminNavigation = [
  {
    label: "Pilotage",
    items: [
      { to: A.HOME, label: "Vue d’ensemble", icon: LayoutDashboard, end: true },
      { to: A.REPORTS, label: "Rapports", icon: BarChart3 },
    ],
  },
  {
    label: "Personnel",
    items: [
      {to:A.HOME+"/compte",label:"Mon compte",icon:Laptop},
      { to: A.EMPLOYEES, label: "Employés", icon: UsersRound },
      { to: A.PLANNING, label: "Planning", icon: CalendarDays },
    ],
  },
  {
    label: "Restaurant",
    items: [
      {to:A.HOME+"/parametres",label:"Paramètres",icon:LayoutGrid},
      { to: A.ORDERS, label: "Commandes", icon: ShoppingBag },
      { to: A.ARCHIVES, label: "Archives des commandes", icon: Archive },
      { to: A.PRODUCTS, label: "Produits", icon: UtensilsCrossed },
      { to: A.CATEGORIES, label: "Catégories", icon: Tags },
      { to: A.TABLES, label: "Plan de salle", icon: LayoutGrid },
      { to: A.RESERVATIONS, label: "Réservations", icon: CalendarCheck },
    ],
  },
  {
    label: "Cuisine",
    items: [
      { to: A.POSTES, label: "Postes de cuisine", icon: ChefHat },
      { to: A.INCIDENTS, label: "Incidents", icon: AlertTriangle },
    ],
  },
  {
    label: "Approvisionnement",
    items: [
      { to: A.STOCK, label: "Stock · Inventaire", icon: Package, end: true },
      { to: A.STOCK_LOTS, label: "Lots", icon: Boxes, parent: A.STOCK, end: true },
      { to: A.STOCK_MOVEMENTS, label: "Mouvements", icon: ArrowLeftRight, parent: A.STOCK, end: true },
      {
        to: A.STOCK_CONTROL,
        label: "Contrôle quotidien",
        icon: ClipboardCheck,
        parent: A.STOCK,
        end: true
      },
      {
        to: A.STOCK_ALERTS,
        label: "Alertes et péremptions",
        icon: AlertTriangle,
        parent: A.STOCK,
        end: true
      },
      { to: A.STOCK_LOSSES, label: "Pertes de stock", icon: TrendingDown, parent: A.STOCK, end: true },
      { to: A.SUPPLIERS, label: "Fournisseurs", icon: Truck },
    ],
  },
  {
    label: "Gestion financière",
    items: [
      { to: A.CAISSE, label: "Caisse et recettes", icon: Wallet },
      { to: A.FACTURES, label: "Factures", icon: FileText },
      { to: A.PROMOTIONS, label: "Codes promotionnels", icon: BadgePercent },
      { to: A.CHARGES, label: "Dépenses et charges", icon: Receipt },
      { to: A.RENTABILITY, label: "Rentabilité", icon: ChartNoAxesCombined },
    ],
  },
  {
    label: "Sécurité",
    items: [
      { to: A.JOURNAL, label: "Journal", icon: ClipboardList },
      { to: A.SESSIONS, label: "Sessions", icon: Laptop },
    ],
  },
];

export const adminItems = adminNavigation.flatMap(
  (group) => group.items
);
