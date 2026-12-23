import { LogOut, Menu } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import BrandLogo from "../../../components/BrandLogo";
import { employeeName, initials, roleLabel } from "../utils";

export default function Header({ onMenu }) {
  const { user, requestLogout, loggingOut } = useAuth();
  return (
    <header className="sticky top-0 z-30 flex min-h-[74px] items-center justify-between gap-3 border-b border-platelio-separator bg-white/95 px-4 backdrop-blur sm:px-7">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Ouvrir le menu"
          onClick={onMenu}
          className="rounded-xl border border-platelio-rule-soft p-2.5 lg:hidden"
        >
          <Menu size={21} />
        </button>
        <span className="hidden text-sm font-semibold text-platelio-muted lg:block">
          Administration
        </span>
        <BrandLogo
          variant="wordmark-dark"
          className="h-6 w-auto max-w-full lg:hidden"
        />
      </div>
      <div className="flex items-center gap-3 sm:gap-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-platelio-cream text-sm font-bold text-platelio-dark">
          {initials(user)}
        </span>
        <div className="hidden max-w-44 sm:block">
          <p className="truncate text-sm font-semibold">{employeeName(user)}</p>
          <p className="text-xs text-platelio-muted">{roleLabel(user?.role)}</p>
        </div>
        <span className="hidden h-8 w-px bg-platelio-rule sm:block" />
        <button
          type="button"
          onClick={requestLogout}
          disabled={loggingOut}
          title="Déconnexion"
          aria-label="Se déconnecter"
          className="flex h-10 items-center gap-2 rounded-xl px-2.5 text-sm font-semibold text-platelio-primary hover:bg-platelio-cream/40"
        >
          <LogOut size={19} />
          <span className="hidden md:inline">Déconnexion</span>
        </button>
      </div>
    </header>
  );
}
