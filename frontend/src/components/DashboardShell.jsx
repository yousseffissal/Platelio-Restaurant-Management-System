import {
    UtensilsCrossed,
    LogOut,
    LayoutDashboard
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function DashboardShell({ title, children }) {

    const { user, logout } = useAuth();

    return (

        <div className="min-h-screen bg-platelio-background">

            <header className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-white px-6 py-4">

                <div className="flex items-center gap-3">

                    <div className="rounded-xl bg-platelio-dark p-3 text-platelio-peach">

                        <UtensilsCrossed size={23} />

                    </div>

                    <span className="text-2xl font-bold">

                        Platelio<span className="text-platelio-primary">.</span>

                    </span>

                </div>

                <div className="flex items-center gap-5">

                    <div className="text-right">

                        <p className="text-sm font-semibold">

                            {user.prenom} {user.nom}

                        </p>

                        <p className="text-xs text-stone-400">

                            {user.role}

                        </p>

                    </div>

                    <button
                        onClick={logout}
                        aria-label="Se déconnecter"
                        className="rounded-xl bg-platelio-cream p-3 text-platelio-primary transition hover:bg-platelio-peach"
                    >

                        <LogOut size={20} />

                    </button>

                </div>

            </header>

            <main className="mx-auto max-w-7xl p-6 lg:p-10">

                <div className="mb-6 flex items-center gap-3 text-sm text-stone-500">

                    <LayoutDashboard size={18} />

                    Tableau de bord

                </div>

                <h1 className="text-3xl font-bold">

                    {title}

                </h1>

                <p className="mt-2 text-sm text-stone-500">

                    Bienvenue, {user.prenom}.

                </p>

                {children}

            </main>

        </div>

    );
}