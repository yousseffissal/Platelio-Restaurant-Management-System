import { ADMIN_ROUTES as A } from "../../../src/routers/routePaths";
import {
  CalendarCheck, CalendarDays, ClipboardList, LayoutDashboard,
  LayoutGrid, UsersRound, Laptop, UtensilsCrossed, Tags, ShoppingBag,
} from "lucide-react";

// Les liens de navigation utilisent exclusivement le router central.
export const adminNavigation = [
  {
    label: "Pilotage",
    items: [{ to: A.HOME, label: "Vue d’ensemble", icon: LayoutDashboard, end: true }],
  },
  {
    label: "Personnel",
    items: [
      { to: A.EMPLOYEES, label: "Employés", icon: UsersRound },
      { to: A.PLANNING, label: "Planning", icon: CalendarDays },
    ],
  },
  {
    label: "Restaurant",
    items: [
      { to: A.ORDERS, label: "Commandes", icon: ShoppingBag },
      { to: A.PRODUCTS, label: "Produits", icon: UtensilsCrossed },
      { to: A.CATEGORIES, label: "Catégories", icon: Tags },
      { to: A.TABLES, label: "Plan de salle", icon: LayoutGrid },
      { to: A.RESERVATIONS, label: "Réservations", icon: CalendarCheck },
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

export const adminItems = adminNavigation.flatMap((group) => group.items);
