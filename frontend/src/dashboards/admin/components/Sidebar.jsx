import { ADMIN_ROUTES as A } from "../../../routers/router";
import { NavLink } from "react-router-dom";
import {
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  LayoutGrid,
  UsersRound,
  Laptop,
  UtensilsCrossed,
  Tags,
  X,
  Truck,
  BarChart3,
} from "lucide-react";
import BrandLogo from "../../../components/BrandLogo";

const items = [
  { to: A.HOME, label: "Vue d’ensemble", icon: LayoutDashboard, end: true },
  { to: A.EMPLOYEES, label: "Employés", icon: UsersRound },
  { to: A.PLANNING, label: "Planning", icon: CalendarDays },
  { to: A.JOURNAL, label: "Journal", icon: ClipboardList },
  { to: A.PRODUCTS, label: "Produits", icon: UtensilsCrossed },
  { to: A.CATEGORIES, label: "Catégories", icon: Tags },
  { to: A.TABLES, label: "Plan de salle", icon: LayoutGrid },
  { to: A.RESERVATIONS, label: "Réservations", icon: CalendarCheck },
   { to: A.SUPPLIERS, label: "Fournisseurs", icon: Truck },
   { to: A.REPORTS, label: "Rapports", icon: BarChart3 },
  { to: A.SESSIONS, label: "Sessions", icon: Laptop },
  
 
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Fermer le menu"
          className="fixed inset-0 z-40 bg-platelio-dark/50 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-platelio-dark text-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:translate-x-0 ${open ? "visible translate-x-0" : "invisible -translate-x-full lg:visible"}`}
      >
        <div className="flex items-center justify-between px-6 pb-9 pt-8">
          <NavLink
            to={A.HOME}
            onClick={onClose}
            aria-label="Platelio — accueil de l’administration"
            className="flex min-w-0 flex-col items-start gap-2"
          >
            <BrandLogo
              variant="wordmark-light"
              className="h-8 w-auto max-w-full"
            />
            <span className="text-[11px] font-medium text-platelio-peach/90">
              Administration
            </span>
          </NavLink>
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/70 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>
        <nav
          aria-label="Navigation de l’administration"
          className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3"
        >
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `relative flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium transition ${isActive ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white"}`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute bottom-3 left-0 top-3 w-1 rounded-r-full bg-platelio-accent" />
                  )}
                  <Icon
                    size={20}
                    className={isActive ? "text-platelio-peach" : ""}
                  />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/10 px-6 py-5 text-xs text-white/50">
          Espace responsable
        </div>
      </aside>
    </>
  );
}
