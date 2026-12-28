import { useState } from "react";

import { Link, Navigate } from "react-router-dom";

import {
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import { DASHBOARDS, CLIENT_ROUTES } from "../routers/router";

import ErrorPage from "./ErrorPage";
import BrandLogo, { BrandLoader } from "../components/BrandLogo";

export default function Login() {
  const { login, user, loading } = useAuth();

  const [form, setForm] = useState({
    identifiant: "",
    motDePasse: "",
  });

  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSubmitting(true);

    try {
      await login({
        identifiant: form.identifiant.trim(),
        motDePasse: form.motDePasse,
      });
    } catch {
      // AuthProvider affiche le message dans la notification partagée.
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="theme-admin">
        <BrandLoader />
      </div>
    );
  }

  if (user) {
    return DASHBOARDS[user.role] ? (
      <Navigate to={DASHBOARDS[user.role]} replace />
    ) : (
      <ErrorPage status={403} />
    );
  }

  return (
    <main
      className="theme-admin min-h-screen bg-platelio-background text-platelio-dark lg:grid lg:grid-cols-2 lg:gap-4 lg:p-4"
    >
      {/* Brand */}
      <section
        className="relative isolate hidden min-h-[calc(100dvh-2rem)] flex-col justify-between overflow-hidden rounded-[28px] border border-platelio-panel bg-gradient-to-br from-white via-white to-platelio-cream p-12 shadow-admin lg:flex xl:p-16"
      >
        <div
          className="pointer-events-none absolute -right-32 -top-32 h-120 w-120 rounded-full border border-platelio-peach/70"
        />
        <div
          className="pointer-events-none absolute -right-12 -top-12 h-100 w-100 rounded-full border border-platelio-peach/70"
        />
        <div
          className="pointer-events-none absolute -bottom-30 -left-30 h-100 w-100 rounded-full bg-platelio-accent/10 blur-3xl"
        />
        <BrandLogo
          variant="full-dark"
          className="relative h-16 w-auto max-w-full self-start"
        />
        <div className="relative max-w-xl">
          <span
            className="inline-flex rounded-full border border-platelio-peach bg-platelio-accent-soft px-4 py-2 text-xs font-bold uppercase tracking-widest text-platelio-accent-text"
          >
            Restaurant Management
          </span>
          <h1 className="mt-8 text-5xl font-extrabold leading-tight tracking-tight xl:text-6xl">
            L'art de gérer.
            <br />
            <span className="text-platelio-primary">Le plaisir de servir.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-8 text-platelio-muted">
            Une plateforme unique pour organiser vos équipes et simplifier la
            gestion quotidienne de votre restaurant.
          </p>
        </div>
        <div
          className="relative flex items-center justify-between border-t border-platelio-border-strong pt-6 text-xs font-medium text-platelio-muted"
        >
          <span>Platelio © {new Date().getFullYear()}</span>
          <span>Espace professionnel</span>
        </div>
      </section>
      {/* Form */}
      <section
        className="flex min-h-screen items-center justify-center px-4 py-8 sm:px-7 sm:py-12 lg:min-h-[calc(100dvh-2rem)]"
      >
        <div
          className="w-full max-w-lg rounded-[28px] border border-platelio-panel bg-white px-5 py-8 shadow-admin sm:px-9 sm:py-10"
        >
          <BrandLogo
            variant="full-dark"
            className="mb-8 h-12 w-auto max-w-full lg:hidden"
          />
          <div className="mb-8">
            <div
              className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-platelio-accent-soft text-platelio-primary"
            >
              <LockKeyhole size={25} />
            </div>
            <p className="text-xs font-semibold uppercase tracking-widest text-platelio-primary">
              Espace personnel
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Bienvenue !
            </h2>
            <p className="mt-3 text-sm leading-6 text-platelio-muted">
              Connectez-vous pour accéder à votre espace de travail.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="identifiant"
                className="mb-2 block text-sm font-semibold"
              >
                Identifiant
              </label>
              <div className="relative">
                <UserRound
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-platelio-muted-light"
                />
                <input
                  id="identifiant"
                  name="identifiant"
                  value={form.identifiant}
                  onChange={handleChange}
                  type="text"
                  placeholder="Matricule ou adresse email"
                  autoComplete="username"
                  required
                  disabled={submitting}
                  className="h-14 w-full rounded-xl border border-platelio-input bg-white pl-12 pr-4 text-sm outline-none transition placeholder:text-platelio-muted-light hover:border-platelio-muted-border focus:border-platelio-accent focus:ring-4 focus:ring-platelio-accent/10"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="motDePasse"
                className="mb-2 block text-sm font-semibold"
              >
                Mot de passe
              </label>
              <div className="relative">
                <LockKeyhole
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-platelio-muted-light"
                />
                <input
                  id="motDePasse"
                  name="motDePasse"
                  value={form.motDePasse}
                  onChange={handleChange}
                  type={showPassword ? "text" : "password"}
                  placeholder="Votre mot de passe"
                  autoComplete="current-password"
                  required
                  disabled={submitting}
                  className="h-14 w-full rounded-xl border border-platelio-input bg-white pl-12 pr-12 text-sm outline-none transition placeholder:text-platelio-muted-light hover:border-platelio-muted-border focus:border-platelio-accent focus:ring-4 focus:ring-platelio-accent/10"
                />
                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? "Masquer le mot de passe"
                      : "Afficher le mot de passe"
                  }
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-platelio-muted-light transition hover:bg-platelio-accent-soft hover:text-platelio-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-platelio-primary"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-platelio-primary font-bold text-white shadow-sm transition hover:bg-platelio-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-platelio-primary disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <LoaderCircle size={20} className="animate-spin" />
                  Connexion...
                </>
              ) : (
                <>
                  Se connecter
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>
          <Link
            to={CLIENT_ROUTES.HOME}
            className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-platelio-primary hover:underline"
          >
            Accéder à l’espace client <ArrowRight size={16} />
          </Link>
          <div
            className="mt-8 flex items-center justify-center gap-2 border-t border-platelio-border pt-5 text-xs text-platelio-muted"
          >
            <ShieldCheck size={17} />
            Connexion sécurisée
          </div>
        </div>
      </section>
    </main>
  );
}
