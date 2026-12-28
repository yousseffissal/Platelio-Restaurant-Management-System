// Présente les informations et les paramètres du compte client.
import {
  Mail,
  Heart,
  ClipboardList,
  MapPin,
  Phone,
  UserRound,
  LogOut,
  ArrowRight,
  ShoppingBag,
  Utensils,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { selectCartCount, selectCartSubtotal } from "../../store/cartSlice";
import { selectFavoriteCount, selectPreferencesStatus } from "../../store/clientPreferencesSlice";
import { useClientAuth } from "../context/ClientAuthContext";
import { formatPrice } from "../cart";
import {
  page,
  heading,
  panel,
  primary,
  secondary,
  accentIcon,
} from "../clientStyles";
import { CLIENT_ROUTES as R } from "../../routers/router";

export default function ClientAccount() {
  const { profile, requestLogout } = useClientAuth();
  const count = useSelector(selectCartCount);
  const favoriteCount = useSelector(selectFavoriteCount);
  const preferenceStatus = useSelector(selectPreferencesStatus);
  const subtotal = useSelector(selectCartSubtotal);
  const initials = [profile.prenom, profile.nom]
    .map((name) => Array.from(name?.trim() || "")[0] || "")
    .join("")
    .toUpperCase();
  return (
    <section className={page}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className={heading}>
            Mon compte
          </h1>
        </div>
        <button type="button" className={secondary} onClick={requestLogout}>
          <LogOut size={18} /> Déconnexion
        </button>
      </div>
      <div className="grid gap-4 tablet:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)]">
        <article
          className={`${panel} overflow-hidden flex flex-col items-center gap-3 pb-6 text-center`}
        >
          <div className="h-28 w-full bg-gradient-to-r from-client-gold-soft via-client-soft to-white" />
          <span
            className="-mt-12 grid h-24 w-24 place-items-center rounded-3xl bg-client-primary text-3xl font-black text-white ring-4 ring-white"
          >
            {initials || <UserRound size={38} />}
          </span>
          <h2 className="break-words text-xl font-extrabold">
            {profile.prenom} {profile.nom}
          </h2>
          <p className="max-w-full px-3 break-all text-sm text-client-muted">
            {profile.email}
          </p>
          <Link to={R.MENU} className={primary + " mt-2"}>
            <Utensils size={18} /> Découvrir le menu <ArrowRight size={18} />
          </Link>
        </article>
        <article className={`${panel} p-5 sm:p-7`}>
          <h2 className="mb-3 text-xl font-extrabold">
            Informations personnelles
          </h2>
          <dl>
            <ProfileField
              icon={UserRound}
              label="Nom complet"
              value={`${profile.prenom} ${profile.nom}`}
            />
            <ProfileField
              icon={Mail}
              label="Adresse e-mail"
              value={profile.email}
            />
            <ProfileField
              icon={Phone}
              label="Téléphone"
              value={profile.telephone || "Non renseigné"}
            />
            <ProfileField
              icon={MapPin}
              label="Adresse"
              value={profile.adresse || "Non renseignée"}
            />
          </dl>
        </article>
        <article className={`${panel} col-span-full flex flex-wrap items-center gap-4 p-5`}>
          <span className={accentIcon}><ClipboardList size={25} /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-extrabold">Mes commandes</h2>
            <p className="text-sm text-client-muted">Suivez vos commandes et retrouvez votre historique.</p>
          </div>
          <Link className={secondary} to={R.ORDERS}>
            Suivre mes commandes <ArrowRight size={18} />
          </Link>
        </article>
        <article className={`${panel} col-span-full flex flex-wrap items-center gap-4 p-5`}>
          <span className={accentIcon}><Heart size={25} /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-extrabold">Mes favoris</h2>
            <p className="text-sm text-client-muted">
              {preferenceStatus === "ready"
                ? `${favoriteCount} plat${favoriteCount === 1 ? "" : "s"} enregistré${favoriteCount === 1 ? "" : "s"}`
                : "Retrouvez vos plats enregistrés."}
            </p>
          </div>
          <Link className={secondary} to={R.FAVORITES}>
            Voir mes favoris <ArrowRight size={18} />
          </Link>
        </article>
        <article
          className={`${panel} col-span-full flex flex-wrap items-center gap-4 p-5`}
        >
          <span className={accentIcon}>
            <ShoppingBag size={25} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-extrabold">Ma sélection</h2>
            <p className="text-sm text-client-muted">
              {count
                ? `${count} article${count === 1 ? "" : "s"} · ${formatPrice(subtotal)}`
                : "Votre panier est vide."}
            </p>
          </div>
          <Link className={secondary} to={R.CART}>
            Voir mon panier <ArrowRight size={18} />
          </Link>
        </article>
      </div>
    </section>
  );
}

function ProfileField({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 border-t border-client-line py-4">
      <span className={accentIcon}>
        <Icon size={21} />
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-client-muted">{label}</dt>
        <dd className="break-words font-bold">{value}</dd>
      </div>
    </div>
  );
}
