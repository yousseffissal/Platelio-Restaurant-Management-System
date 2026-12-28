// Centralise la navigation publique et les accès du client.
import { useEffect, useRef, useState } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import {
  ShoppingBag,
  UserRound,
  Menu,
  X,
  House,
  Utensils,
  Heart,
  Sparkles,
  BadgePercent,
  ClipboardList,
  ChevronRight,
  UsersRound,
} from "lucide-react";
import BrandLogo from "../../components/BrandLogo";
import { useClientAuth } from "../context/ClientAuthContext";
import { useSelector } from "react-redux";
import { selectCartCount } from "../../store/cartSlice";
import { selectFavoriteCount } from "../../store/clientPreferencesSlice";
import { CLIENT_ROUTES as R } from "../../routers/router";
import { container, iconButton, primary } from "../clientStyles";

const navClass = ({ isActive }) =>
  `relative flex items-center gap-2 rounded-full px-4 py-3 text-sm font-bold transition ${isActive ? "text-client-primary bg-client-soft" : "text-client-muted hover:text-client-primary"}`;
const drawerClass = ({ isActive }) =>
  `flex min-h-12 items-center gap-3 rounded-2xl px-4 py-3 font-semibold ${isActive ? "bg-client-soft text-client-primary" : "hover:bg-client-soft"}`;

export default function ClientHeader() {
  const { profile, loading } = useClientAuth();
  const count = useSelector(selectCartCount);
  const favoriteCount = useSelector(selectFavoriteCount);
  const favorites = profile ? favoriteCount : 0;
  const drawer = useRef(null);
  const location = useLocation();
  const [scrolled, setScrolled] = useState(() => window.scrollY > 8);
  const accountRoute = profile || loading ? R.ACCOUNT : R.LOGIN;
  const accountLabel = profile ? "Mon compte" : "Connexion";
  const initials = [profile?.prenom, profile?.nom]
    .map((value) => value?.trim()?.[0] || "")
    .join("")
    .toUpperCase();
  const closeMenu = () => drawer.current?.close();

  // Le header flotte en haut, puis rejoint le bord supérieur au défilement.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    drawer.current?.close();
  }, [location.pathname]);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = (event) => {
      if (event.matches) closeMenu();
    };
    media.addEventListener("change", closeOnDesktop);
    return () => media.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <header
      className={`fixed z-30 border border-client-line bg-client-surface shadow-header transition-[top,left,right,border-radius] duration-300 motion-reduce:transition-none ${scrolled ? "inset-x-0 top-0 rounded-b-[28px] rounded-t-none border-t-0" : "left-2 right-2 top-2 rounded-full"}`}
    >
      <div
        className={`${container} flex h-[75px] items-center justify-between px-2 sm:px-4 gap-2 sm:h-[75px] tablet:h-[80px] tablet:gap-5`}
      >
        <Link
          to={R.HOME}
          className="w-[106px] shrink-0 xs:w-32 tablet:w-40"
          aria-label="Platelio — accueil"
        >
          <BrandLogo variant="full-dark" className="h-auto w-full" />
        </Link>
        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label="Navigation principale"
        >
          <NavLink to={R.HOME} end className={navClass}>
            Accueil
          </NavLink>
          <NavLink to={R.MENU} className={navClass}>
            Notre menu
          </NavLink>
          <NavLink
            to={R.SPECIAL}
            className={({ isActive }) => `hidden items-center rounded-full px-3 py-3 text-sm font-bold xl:flex ${isActive ? "bg-client-soft text-client-primary" : "text-client-muted hover:text-client-primary"}`}
          >
            Spécial
          </NavLink>
          <NavLink
            to={R.PROMOTIONS}
            className={({ isActive }) => `hidden items-center rounded-full px-3 py-3 text-sm font-bold xl:flex ${isActive ? "bg-client-soft text-client-primary" : "text-client-muted hover:text-client-primary"}`}
          >Promotions</NavLink>
          {profile && <NavLink to={R.ORDERS} className={navClass}>Commandes</NavLink>}
          <NavLink to={R.TEAM} className={navClass}>Notre équipe</NavLink>
        </nav>
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
          <NavLink
            to={R.FAVORITES}
            className="relative hidden h-11 w-11 shrink-0 place-items-center rounded-full border border-client-line text-client-primary hover:bg-client-soft tablet:grid"
            aria-label={`Favoris, ${favorites} article(s)`}
          >
            <Heart size={21} />
            {favorites > 0 && (
              <span
                className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-client-primary px-1 text-[10px] font-bold text-white"
              >
                {favorites > 99 ? "99+" : favorites}
              </span>
            )}
          </NavLink>
          <Link
            to={accountRoute}
            className="flex min-w-0 items-center gap-1.5 rounded-full border border-client-line p-1 transition hover:border-client-line-hover sm:gap-2 tablet:pr-3"
            aria-label={accountLabel}
          >
            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-client-soft text-sm font-extrabold text-client-primary ring-1 ring-client-line"
            >
              {profile && initials ? initials : <UserRound size={20} />}
            </span>
            <span className="hidden max-w-[100px] truncate text-sm font-bold tablet:block">
              {profile ? profile.prenom : "Connexion"}
            </span>
          </Link>
          <Link
            to={R.CART}
            className="flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-client-yellow px-2 text-sm font-bold text-client-ink transition hover:bg-client-orange hover:text-white sm:gap-2 sm:px-3"
            aria-label={`Panier, ${count} article(s)`}
          >
            <ShoppingBag size={20} />
            <span className="hidden sm:inline">Panier</span>
            <b
              className="grid min-h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[10px] text-client-primary"
            >
              {count > 99 ? "99+" : count}
            </b>
          </Link>
          <button
            type="button"
            className={`${iconButton} !h-10 !w-10 rounded-full lg:hidden`}
            aria-label="Ouvrir le menu"
            aria-haspopup="dialog"
            onClick={() => drawer.current?.showModal()}
          >
            <Menu size={22} />
          </button>
        </div>
      </div>
      <dialog
        ref={drawer}
        aria-labelledby="client-drawer-title"
        className="fixed inset-y-0 left-auto right-0 m-0 h-full max-h-full w-full max-w-[360px] overflow-y-auto border-0 bg-client-surface p-0 text-client-ink shadow-xl backdrop:bg-black/20 backdrop:backdrop-blur-sm"
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMenu();
        }}
      >
        <div className="flex min-h-full flex-col gap-6 p-5">
          <div className="flex items-center justify-between gap-3">
            <span id="client-drawer-title">
              <BrandLogo variant="full-dark" className="h-auto w-32" />
            </span>
            <button
              className={iconButton}
              type="button"
              aria-label="Fermer le menu"
              onClick={closeMenu}
            >
              <X size={22} />
            </button>
          </div>
          <nav className="grid gap-2" aria-label="Navigation mobile">
            <NavLink
              to={R.HOME}
              end
              className={drawerClass}
              onClick={closeMenu}
            >
              <House size={21} /> Accueil{" "}
              <ChevronRight className="ml-auto" size={17} />
            </NavLink>
            <NavLink to={R.MENU} className={drawerClass} onClick={closeMenu}>
              <Utensils size={21} /> Notre menu{" "}
              <ChevronRight className="ml-auto" size={17} />
            </NavLink>
            <NavLink to={R.TEAM} className={drawerClass} onClick={closeMenu}>
              <UsersRound size={21} /> Notre équipe <ChevronRight className="ml-auto" size={17} />
            </NavLink>
            <NavLink to={R.SPECIAL} className={drawerClass} onClick={closeMenu}>
              <Sparkles size={21} /> Menu spécial <ChevronRight className="ml-auto" size={17} />
            </NavLink>
            <NavLink to={R.PROMOTIONS} className={drawerClass} onClick={closeMenu}>
              <BadgePercent size={21} /> Promotions <ChevronRight className="ml-auto" size={17} />
            </NavLink>
            <NavLink
              to={R.FAVORITES}
              className={drawerClass}
              onClick={closeMenu}
            >
              <Heart size={21} /> Mes favoris{" "}
              <b className="ml-auto rounded-full bg-client-soft px-2 text-client-primary">
                {favorites}
              </b>
            </NavLink>
            <NavLink to={R.ORDERS} className={drawerClass} onClick={closeMenu}>
              <ClipboardList size={21} /> Mes commandes
              <ChevronRight className="ml-auto" size={17} />
            </NavLink>
            <NavLink to={R.CART} className={drawerClass} onClick={closeMenu}>
              <ShoppingBag size={21} /> Mon panier{" "}
              <b className="ml-auto rounded-full bg-client-yellow px-2">
                {count}
              </b>
            </NavLink>
            <NavLink
              to={accountRoute}
              className={drawerClass}
              onClick={closeMenu}
            >
              <UserRound size={21} /> {accountLabel}{" "}
              <ChevronRight className="ml-auto" size={17} />
            </NavLink>
          </nav>
          {!profile && !loading && (
            <Link className={primary} to={R.REGISTER} onClick={closeMenu}>
              Créer un compte
            </Link>
          )}
        </div>
      </dialog>
    </header>
  );
}
