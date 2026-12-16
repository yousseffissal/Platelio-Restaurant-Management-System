import { Outlet } from "react-router-dom";

import {
    UtensilsCrossed,
    LogOut,
    UserRound
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import { ROLE_LABELS } from "../tools/roles";

export default function DashboardLayout({ title }) {

    const { user, logout } = useAuth();

    return (

        <div className="min-h-screen bg-platelio-background">

            <header className="flex min-h-20 flex-wrap items-center justify-between gap-4 bg-platelio-dark px-6 py-4 text-white lg:px-10">

                <div className="flex items-center gap-3">

                    <div className="rounded-xl bg-platelio-accent p-2.5 text-platelio-dark">

                        <UtensilsCrossed size={23} />

                    </div>

                    <span className="text-2xl font-bold">

                        Platelio<span className="text-platelio-accent">.</span>

                    </span>

                </div>

                <div className="flex items-center gap-5">

                    <div className="flex items-center gap-3">

                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-platelio-peach text-platelio-dark">

                            <UserRound size={20} />

                        </div>

                        <div className="hidden sm:block">

                            <p className="text-sm font-semibold">

                                {user.prenom} {user.nom}

                            </p>

                            <p className="text-xs text-white/50">

                                {ROLE_LABELS[user.role]}

                            </p>

                        </div>

                    </div>

                    <button
                        onClick={logout}
                        title="Se déconnecter"
                        aria-label="Se déconnecter"
                        className="rounded-xl border border-white/15 p-3 transition hover:bg-platelio-primary"
                    >

                        <LogOut size={19} />

                    </button>

                </div>

            </header>

            <main className="p-6 lg:p-10">

                <p className="text-xs font-semibold uppercase tracking-widest text-platelio-primary">

                    Espace professionnel

                </p>

                <h1 className="mt-3 text-3xl font-bold">

                    {title}

                </h1>

                <p className="mt-2 text-sm text-stone-500">

                    Bienvenue, {user.prenom}.

                </p>

                <div className="mt-8">

                    <Outlet />

                </div>

            </main>

        </div>

    );
}