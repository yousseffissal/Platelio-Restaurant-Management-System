import { Link } from "react-router-dom";
import {
  ArrowLeft,
  FileQuestion,
  ShieldAlert,
  AlertTriangle,
} from "lucide-react";
import BrandLogo from "../../components/BrandLogo";
import { CLIENT_ROUTES as R } from "../../routers/router";
import { page, primary } from "../clientStyles";

export default function ClientErrorPage({ status = 404, standalone = false }) {
  const Icon =
    status === 403
      ? ShieldAlert
      : status === 404
        ? FileQuestion
        : AlertTriangle;
  const title =
    status === 403
      ? "Accès interdit"
      : status === 404
        ? "Page introuvable"
        : "Une erreur est survenue";
  const description =
    status === 403
      ? "Vous ne disposez pas des autorisations nécessaires."
      : status === 404
        ? "La page ou l’article que vous recherchez n’est pas disponible."
        : "Nous n’avons pas pu afficher cette page. Retournez à l’accueil pour reprendre votre navigation.";
  return (
    <section
      className={`${page} flex flex-col items-center justify-center text-center ${standalone ? "min-h-screen text-client-ink" : ""}`}
    >
      <div
        className="flex w-full max-w-lg flex-col items-center rounded-[32px] border border-client-line bg-client-surface px-6 py-10 shadow-client sm:py-14"
      >
        <span
          className="mb-3 grid h-24 w-24 place-items-center rounded-3xl bg-client-gold-soft text-client-primary"
        >
          <Icon size={45} />
        </span>
        <BrandLogo
          variant="wordmark-dark"
          className="my-4 h-8 w-auto max-w-full"
        />
        <h1
          className="text-7xl font-black leading-none tracking-tighter text-client-primary sm:text-8xl"
        >
          {status}
        </h1>
        <h2 className="mt-4 text-2xl font-extrabold sm:text-3xl">{title}</h2>
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-client-muted">
          {description}
        </p>
        <Link to={R.HOME} className={`${primary} mt-7`}>
          <ArrowLeft size={19} /> Retour à l’accueil
        </Link>
      </div>
    </section>
  );
}
