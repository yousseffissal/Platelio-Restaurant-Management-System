import { useState } from "react";

import { Navigate } from "react-router-dom";

import {
    UtensilsCrossed,
    UserRound,
    LockKeyhole,
    Eye,
    EyeOff,
    ArrowRight,
    LoaderCircle,
    ShieldCheck,
    AlertCircle
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import { DASHBOARDS } from "../tools/roles";

import ErrorPage from "./ErrorPage";

export default function Login() {

    const { login, user, loading } = useAuth();

    const [form, setForm] = useState({
        identifiant: "",
        motDePasse: ""
    });

    const [showPassword, setShowPassword] = useState(false);

    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");

    function handleChange(event) {

        setForm(previous => ({
            ...previous,
            [event.target.name]: event.target.value
        }));

    }

    async function handleSubmit(event) {

        event.preventDefault();

        setError("");
        setSubmitting(true);

        try {

            await login({
                identifiant: form.identifiant.trim(),
                motDePasse: form.motDePasse
            });

        } catch (error) {

            setError(
                error.response?.data?.message ||
                "Impossible de se connecter au serveur."
            );

        } finally {

            setSubmitting(false);

        }
    }

    if (loading) {

        return (

            <div className="flex min-h-screen items-center justify-center bg-platelio-background">

                <LoaderCircle
                    size={35}
                    className="animate-spin text-platelio-primary"
                />

            </div>

        );
    }

    if (user) {

        return DASHBOARDS[user.role]
            ? <Navigate to={DASHBOARDS[user.role]} replace />
            : <ErrorPage status={403} />;

    }

    return (

        <main className="min-h-screen bg-platelio-background lg:grid lg:grid-cols-2">

            {/* Brand */}

            <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-platelio-dark p-16 text-white lg:flex">

                <div className="pointer-events-none absolute -right-32 -top-32 h-120 w-120 rounded-full border border-platelio-peach/15" />

                <div className="pointer-events-none absolute -right-12 -top-12 h-100 w-100 rounded-full border border-platelio-peach/15" />

                <div className="pointer-events-none absolute -bottom-30 -left-30 h-100 w-100 rounded-full bg-platelio-primary/25 blur-3xl" />

                <div className="relative flex items-center gap-4">

                    <div className="rounded-2xl bg-platelio-accent p-3 text-platelio-dark">

                        <UtensilsCrossed size={28} />

                    </div>

                    <span className="text-3xl font-bold tracking-tight">

                        Platelio<span className="text-platelio-accent">.</span>

                    </span>

                </div>

                <div className="relative max-w-xl">

                    <span className="inline-block rounded-full border border-white/15 px-4 py-2 text-xs font-medium uppercase tracking-widest text-platelio-peach">

                        Restaurant Management

                    </span>

                    <h1 className="mt-8 text-5xl font-bold leading-tight xl:text-6xl">

                        L'art de gérer.

                        <br />

                        <span className="text-platelio-peach">

                            Le plaisir de servir.

                        </span>

                    </h1>

                    <p className="mt-6 max-w-md text-lg leading-8 text-white/60">

                        Une plateforme unique pour organiser vos équipes
                        et simplifier la gestion quotidienne
                        de votre restaurant.

                    </p>

                </div>

                <div className="relative flex items-center justify-between border-t border-white/10 pt-6 text-xs text-white/50">

                    <span>Platelio © {new Date().getFullYear()}</span>

                    <span>Espace professionnel</span>

                </div>

            </section>

            {/* Form */}

            <section className="flex min-h-screen items-center justify-center px-7 py-12">

                <div className="w-full max-w-md">

                    <div className="mb-10 flex items-center gap-3 lg:hidden">

                        <UtensilsCrossed
                            size={30}
                            className="text-platelio-primary"
                        />

                        <span className="text-3xl font-bold">
                            Platelio.
                        </span>

                    </div>

                    <div className="mb-8">

                        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-platelio-cream text-platelio-primary">

                            <LockKeyhole size={25} />

                        </div>

                        <p className="text-xs font-semibold uppercase tracking-widest text-platelio-primary">

                            Espace personnel

                        </p>

                        <h2 className="mt-3 text-4xl font-bold tracking-tight">

                            Bienvenue !

                        </h2>

                        <p className="mt-3 text-sm leading-6 text-stone-500">

                            Connectez-vous pour accéder à votre espace de travail.

                        </p>

                    </div>

                    {error && (

                        <div
                            role="alert"
                            className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                        >

                            <AlertCircle size={20} className="shrink-0" />

                            {error}

                        </div>

                    )}

                    <form
                        onSubmit={handleSubmit}
                        className="space-y-6"
                    >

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
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400"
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
                                    className="h-14 w-full rounded-xl border border-stone-200 bg-white pl-12 pr-4 text-sm outline-none transition focus:border-platelio-accent focus:ring-4 focus:ring-platelio-accent/10"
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
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400"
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
                                    className="h-14 w-full rounded-xl border border-stone-200 bg-white pl-12 pr-12 text-sm outline-none transition focus:border-platelio-accent focus:ring-4 focus:ring-platelio-accent/10"
                                />

                                <button
                                    type="button"
                                    aria-label={showPassword
                                        ? "Masquer le mot de passe"
                                        : "Afficher le mot de passe"}
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-400"
                                >

                                    {showPassword
                                        ? <EyeOff size={20} />
                                        : <Eye size={20} />}

                                </button>

                            </div>

                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-platelio-primary font-semibold text-white shadow-lg shadow-platelio-primary/15 transition hover:bg-[#A52A1C] disabled:opacity-60"
                        >

                            {submitting ? (

                                <>

                                    <LoaderCircle
                                        size={20}
                                        className="animate-spin"
                                    />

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

                    <div className="mt-9 flex items-center justify-center gap-2 border-t border-stone-200 pt-6 text-xs text-stone-400">

                        <ShieldCheck size={17} />

                        Connexion sécurisée

                    </div>

                </div>

            </section>

        </main>

    );
}