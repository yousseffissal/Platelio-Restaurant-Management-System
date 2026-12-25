import { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import { ChevronRight, ShieldCheck, X } from "lucide-react";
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
import { ADMIN_ROUTES as A } from "../../../routers/router";
import { adminNavigation } from "../adminNavigation";
import { iconButton } from "../styles";

function SidebarContent({ onClose, mobile = false }) {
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
      <div className="flex items-start justify-between gap-2 border-b border-platelio-border px-5 pb-5 pt-6">
        <NavLink
          to={A.HOME}
          onClick={onClose}
          aria-label="Platelio — accueil de l’administration"
          className="min-w-0"
        >
          <BrandLogo variant="full-dark" className="h-auto w-36 max-w-full" />
          <span className="mt-2 block text-xs font-semibold text-platelio-muted">Administration</span>
        </NavLink>
        {mobile && (
          <button type="button" aria-label="Fermer le menu" onClick={onClose} className={iconButton}>
            <X size={20} />
          </button>
        )}
      </div>
      <nav aria-label="Navigation de l’administration" className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {adminNavigation.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-platelio-muted-light">{group.label}</p>
            <div className="space-y-1">
              {group.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `group relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-platelio-accent ${isActive ? "bg-platelio-accent-soft text-platelio-primary" : "text-platelio-muted hover:bg-platelio-subtle hover:text-platelio-dark"}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon size={19} strokeWidth={isActive ? 2.3 : 1.8} className={isActive ? "shrink-0 text-platelio-primary" : "shrink-0"} />
                      <span className="flex-1">{label}</span>
                      {isActive && <ChevronRight size={16} className="shrink-0" />}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="mx-3 mb-3 flex items-center gap-2.5 rounded-2xl bg-platelio-subtle px-3 py-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-platelio-primary"><ShieldCheck size={19} /></span>
        <div className="min-w-0">
          <p className="text-xs font-bold">Espace responsable</p>
          <p className="text-[11px] text-platelio-muted">Accès sécurisé</p>
        </div>
      </div>
    </>
  );
}

export default function Sidebar({ open, onClose }) {
  const drawer = useRef(null);

  useEffect(() => {
    const dialog = drawer.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = (event) => {
      if (event.matches) onClose();
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [onClose]);

  return (
    <>
      <aside className="sticky top-4 hidden h-[calc(100dvh-2rem)] w-[234px] shrink-0 flex-col overflow-hidden rounded-[26px] border border-platelio-panel bg-white shadow-admin lg:flex 2xl:w-[252px]">
        <SidebarContent onClose={onClose} />
      </aside>
      <dialog
        ref={drawer}
        id="admin-drawer"
        aria-label="Menu administration"
        className="fixed inset-y-0 left-0 right-auto m-0 h-full max-h-full w-[min(86vw,310px)] max-w-none overflow-hidden border-0 bg-white p-0 text-platelio-dark shadow-2xl backdrop:bg-black/35 backdrop:backdrop-blur-sm"
        onCancel={(event) => { event.preventDefault(); onClose(); }}
        onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      >
        <div className="flex h-full flex-col"><SidebarContent mobile onClose={onClose} /></div>
      </dialog>
    </>
  );
}
