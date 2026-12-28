import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  CheckCircle2,
} from "lucide-react";
import { clientAuthApi, clientError } from "../api/clientApi";
import { useClientAuth } from "../context/ClientAuthContext";
import { clientReturnPath, CLIENT_ROUTES as R } from "../../routers/router";
import {
  page,
  panel,
  heading,
  textLink,
  primary,
  field,
  label,
  accentIcon,
} from "../clientStyles";
import { ErrorState, LoadingState } from "../components/ClientUI";

export default function ClientAuthPage({ register = false }) {
  const auth = useClientAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const returnTo = clientReturnPath(location.state?.returnTo);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const registered = !register && location.state?.registered;

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") || "").trim();
    const motDePasse = String(data.get("motDePasse") || "");
    if (
      register &&
      ([...motDePasse].length < 15 ||
        new TextEncoder().encode(motDePasse).length > 72)
    ) {
      setError(
        "Le mot de passe doit contenir au moins 15 caractères et au maximum 72 octets.",
      );
      return;
    }
    if (register && motDePasse !== data.get("confirmation")) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    setBusy(true);
    try {
      if (register) {
        await clientAuthApi.register({
          nom: String(data.get("nom")).trim(),
          prenom: String(data.get("prenom")).trim(),
          telephone: String(data.get("telephone") || "").trim() || null,
          adresse: String(data.get("adresse") || "").trim() || null,
          email,
          motDePasse,
        });
        navigate(R.LOGIN, {
          replace: true,
          state: { registered: true, email, returnTo },
        });
      } else if (await auth.login({ email, motDePasse })) {
        navigate(returnTo, { replace: true });
      }
    } catch (err) {
      setError(clientError(err));
    } finally {
      setBusy(false);
    }
  }

  if (auth.loading)
    return (
      <div className={page}>
        <LoadingState text="Vérification de votre session…" />
      </div>
    );
  if (auth.profile) return <Navigate to={returnTo} replace />;
  if (auth.error)
    return (
      <div className={page}>
        <ErrorState message={auth.error} onRetry={auth.retry} />
      </div>
    );

  return (
    <section className={page}>
      <div
        className={`${panel} mx-auto grid max-w-[1060px] overflow-hidden tablet:grid-cols-[minmax(0,.92fr)_minmax(0,1fr)]`}
      >
        <div
          className="relative isolate min-h-[155px] overflow-hidden bg-client-surface tablet:min-h-full"
        >
          <img
            src={`${import.meta.env.BASE_URL}images/client/restaurant-hero.webp`}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-40 tablet:opacity-100"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-white via-white/60 to-transparent"
            aria-hidden="true"
          />
          <div className="absolute inset-x-0 bottom-0 p-5 text-client-primary sm:p-9">
            <h2 className="text-3xl font-black leading-tight tracking-tight lg:text-5xl">
              Le plaisir
              <br />
              de choisir.
            </h2>
          </div>
        </div>
        <div className="flex min-w-0 flex-col justify-center gap-5 p-5 sm:p-9">
          <Link className={textLink} to={R.HOME}>
            <ArrowLeft size={16} /> Retour à l’accueil
          </Link>
          <div className="grid gap-3">
            <span className={accentIcon}>
              <LockKeyhole size={24} />
            </span>
            <h1 className={heading}>
              {register ? (
                <>
                  Créer <span className="text-client-primary">un compte.</span>
                </>
              ) : (
                <>
                  Bon <span className="text-client-primary">retour !</span>
                </>
              )}
            </h1>
            <p className="text-sm text-client-muted">
              {register
                ? "Rejoignez Platelio pour accéder à votre espace client."
                : "Connectez-vous à votre espace client."}
            </p>
          </div>
          {registered && (
            <div
              className="flex items-center gap-2 rounded-2xl bg-client-success-soft p-3 text-sm text-client-green"
              role="status"
            >
              <CheckCircle2 size={19} /> Compte créé. Vous pouvez vous
              connecter.
            </div>
          )}
          {error && (
            <div
              className="rounded-2xl bg-client-error-soft p-3 text-sm text-client-error"
              role="alert"
            >
              {error}
            </div>
          )}
          <form onSubmit={submit} className="grid gap-4" autoComplete="on">
            {register && (
              <div className="grid min-w-0 gap-3 xs:grid-cols-2">
                <label className={label}>
                  Prénom{" "}
                  <input
                    className={field}
                    name="prenom"
                    autoComplete="given-name"
                    type="text"
                    maxLength={80}
                    required
                    placeholder="Votre prénom"
                  />
                </label>
                <label className={label}>
                  Nom{" "}
                  <input
                    className={field}
                    name="nom"
                    autoComplete="family-name"
                    type="text"
                    maxLength={80}
                    required
                    placeholder="Votre nom"
                  />
                </label>
              </div>
            )}
            <label className={label}>
              Adresse e-mail{" "}
              <input
                className={field}
                name="email"
                type="email"
                autoComplete="email"
                maxLength={120}
                defaultValue={location.state?.email || ""}
                required
                placeholder="exemple@email.com"
              />
            </label>
            {register && (
              <>
                <label className={label}>
                  Téléphone (facultatif){" "}
                  <input
                    className={field}
                    name="telephone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={20}
                    placeholder="+212 …"
                  />
                </label>
                <label className={label}>
                  Adresse (facultative){" "}
                  <input
                    className={field}
                    name="adresse"
                    autoComplete="street-address"
                    maxLength={255}
                    placeholder="Votre adresse"
                  />
                </label>
              </>
            )}
            <label className={label}>
              Mot de passe
              <div className="relative">
                <input
                  className={`${field} pr-12`}
                  name="motDePasse"
                  type={showPassword ? "text" : "password"}
                  autoComplete={register ? "new-password" : "current-password"}
                  minLength={register ? 15 : undefined}
                  required
                  placeholder={
                    register ? "15 caractères minimum" : "Votre mot de passe"
                  }
                />
                <button
                  className="absolute right-1 top-1 grid h-11 w-11 place-items-center rounded-xl text-client-muted hover:text-client-primary"
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={
                    showPassword
                      ? "Masquer le mot de passe"
                      : "Afficher le mot de passe"
                  }
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </label>
            {register && (
              <label className={label}>
                Confirmer le mot de passe{" "}
                <input
                  className={field}
                  name="confirmation"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  placeholder="Répétez votre mot de passe"
                />
              </label>
            )}
            <button
              type="submit"
              className={`${primary} w-full`}
              disabled={busy}
            >
              {busy ? (
                <LoaderCircle className="animate-spin" size={20} />
              ) : null}
              {busy
                ? "Veuillez patienter…"
                : register
                  ? "Créer mon compte"
                  : "Se connecter"}
              {!busy && <ArrowRight size={19} />}
            </button>
          </form>
          <p className="text-center text-sm text-client-muted">
            {register ? "Déjà un compte ?" : "Pas encore de compte ?"}
            {" "}
            <Link
              className={textLink}
              to={register ? R.LOGIN : R.REGISTER}
              state={{ returnTo }}
            >
              {register ? "Se connecter" : "Créer un compte"}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
