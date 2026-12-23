import { useState } from "react";
import {
    LogOut,
    Laptop,
    LayoutDashboard
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import BrandLogo from "./BrandLogo";
import SessionManager from "./SessionManager";

export default function DashboardShell({ title, children }) {

    const { user, requestLogout, loggingOut } = useAuth();
    const [showSessions, setShowSessions] = useState(false);

    return (

        <div className="min-h-screen bg-platelio-background">

            <header className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-white px-6 py-4">

                <BrandLogo variant="full-dark" className="h-12 w-auto max-w-full" />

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
                        type="button"
                        aria-expanded={showSessions}
                        onClick={() => setShowSessions(value => !value)}
                        className="inline-flex items-center gap-2 rounded-xl border border-[#e7d9d4] px-3 py-3 text-sm font-semibold text-platelio-dark hover:bg-platelio-cream/40"
                    >
                        <Laptop size={20} />
                        <span className="hidden sm:inline">Mes sessions</span>
                        <span className="sr-only sm:hidden">Mes sessions</span>
                    </button>

                    <button
                        onClick={requestLogout}
                        disabled={loggingOut}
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

                {showSessions && (
                    <div className="my-6">
                        <SessionManager />
                    </div>
                )}

                {children}

            </main>

        </div>

    );
}