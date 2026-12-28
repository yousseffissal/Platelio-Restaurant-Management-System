import useRestaurantSettings from "./useRestaurantSettings";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Mail,
  MapPin,
  Phone,
  Utensils,
  Heart,
  ShoppingBag,
} from "lucide-react";
import BrandLogo from "../../components/BrandLogo";
import { CLIENT_ROUTES as R } from "../../routers/router";
import { useClientAuth } from "../context/ClientAuthContext";
import { restaurantInfo as info } from "../restaurantInfo";
import { container } from "../clientStyles";

const footerLink =
  "inline-flex items-center gap-2 text-sm text-client-muted transition hover:text-client-primary hover:underline";
export default function ClientFooter() {
  const { profile } = useClientAuth();
  const settings=useRestaurantSettings();
  return (
    <footer className="border-t border-client-line bg-client-surface text-client-ink">
      <div
        className={`${container} grid grid-cols-1 gap-8 px-5 py-10 md:grid-cols-[1.25fr_1fr_1.1fr] lg:py-12 lg:px-12`}
      >
        <div className="space-y-4">
          <Link to={R.HOME} aria-label="Accueil Platelio">
            <BrandLogo variant="full-dark" className="h-auto w-36" />
          </Link>
          <p className="max-w-xs text-sm leading-relaxed text-client-muted">
            {info.description}
          </p>
          <Link
            to={R.MENU}
            className="inline-flex items-center gap-2 font-bold text-client-primary hover:underline"
          >
            Découvrir le menu <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="grid content-start gap-3">
          <h2 className="font-extrabold">Navigation</h2>
          <Link className={footerLink} to={R.HOME}>
            Accueil
          </Link>
          <Link className={footerLink} to={R.MENU}>
            <Utensils size={16} /> Notre carte
          </Link>
          <Link className={footerLink} to={R.FAVORITES}>
            <Heart size={16} /> Mes favoris
          </Link>
          <Link className={footerLink} to={R.TEAM}>Notre équipe</Link>
          <Link className={footerLink} to={R.ACCOUNT}>
            Mon compte
          </Link>
          <Link className={footerLink} to={R.CART}>
            <ShoppingBag size={16} /> Mon panier
          </Link>
          {!profile && (
            <Link className={footerLink} to={R.REGISTER}>
              Créer un compte
            </Link>
          )}
        </div>
        <div className="grid content-start gap-3">
              <h2 className="font-extrabold">Nous contacter</h2>
              {info.address && (
                <p className={footerLink}>
                  <MapPin size={17} className="shrink-0" /> {info.address}
                </p>
              )}
              {info.email && (
                <a className={footerLink} href={`mailto:${info.email}`}>
                  <Mail size={17} className="shrink-0" />{" "}
                  <span className="break-all">{info.email}</span>
                </a>
              )}
              <p className="text-sm text-client-muted">Ouvert de 08:00 à minuit</p>
              {settings?.telephone && (
                <a
                  className={footerLink}
                  href={`tel:${settings.telephone.replace(/\s/g, "")}`}
                >
                  <Phone size={17} /> Réservations : {settings.telephone}
                </a>
              )}
        </div>
      </div>
      <div
        className={`${container} flex flex-wrap items-center justify-between gap-2 border-t border-client-line py-5 text-xs text-client-muted`}
      >
        <span>
          © {new Date().getFullYear()} {info.name}. Tous droits réservés.
        </span>
        <Link className="hover:text-client-primary" to={R.MENU}>
          Notre menu
        </Link>
      </div>
    </footer>
  );
}
