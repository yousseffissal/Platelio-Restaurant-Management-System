import { ChevronRight, LogOut, Menu } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import BrandLogo from "../../../components/BrandLogo";
import { iconButton } from "../styles";
import { dashboardNavigation } from "../../dashboardNavigation";
import { ROLES } from "../../../tools/roles";
import { employeeName, initials, roleLabel } from "../utils";

export default function Header({ space = dashboardNavigation[ROLES.ADMIN], onMenu, menuOpen }) {
  const { user, requestLogout, loggingOut } = useAuth();
  const { pathname } = useLocation();
  const current = space.navigation.flatMap((group) => group.items).find(({ to }) => to === pathname.replace(/\/$/, ""));
  return (
    <header
      className="sticky top-2 z-30 mx-2 flex min-h-[68px] items-center justify-between gap-2 rounded-[22px] border border-platelio-panel bg-white/95 px-3 py-2.5 shadow-admin backdrop-blur sm:mx-3 sm:gap-4 sm:px-5 lg:top-4 lg:mx-0 lg:min-h-[72px]"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          aria-label="Ouvrir le menu"
          aria-expanded={menuOpen}
          aria-controls="admin-drawer"
          aria-haspopup="dialog"
          onClick={onMenu}
          className={`${iconButton} lg:hidden`}
        >
          <Menu size={22} />
        </button>
        <Link to={space.home} aria-label={`Platelio — ${space.title}`} className="shrink-0 lg:hidden">
          <BrandLogo variant="full-dark" className="h-auto w-24 xs:w-32" />
        </Link>
        <nav aria-label="Fil d’Ariane" className="hidden min-w-0 items-center gap-2 text-sm lg:flex">
          <Link
            to={space.home}
            className="font-medium text-platelio-muted transition hover:text-platelio-primary"
          >
            {space.title}
          </Link>
          <ChevronRight size={15} className="shrink-0 text-platelio-muted-light" />
          <span className="truncate font-bold" aria-current="page">{current?.label || "Page"}</span>
        </nav>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div
          className="flex min-w-0 items-center gap-2.5 rounded-full border border-platelio-border p-1 sm:pr-3"
        >
          <span
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-platelio-accent-soft text-xs font-extrabold text-platelio-primary ring-1 ring-platelio-peach"
          >
            {initials(user)}
          </span>
          <div className="hidden max-w-36 sm:block">
            <p className="truncate text-xs font-bold">{employeeName(user)}</p>
            <p className="text-[11px] text-platelio-muted">{roleLabel(user?.role)}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={requestLogout}
          disabled={loggingOut}
          title="Déconnexion"
          aria-label="Se déconnecter"
          className={`${iconButton} !rounded-full text-platelio-primary`}
        >
          <LogOut size={19} />
        </button>
      </div>
    </header>
  );
}
