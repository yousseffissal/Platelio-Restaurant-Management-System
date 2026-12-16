import { Link } from "react-router-dom";

import {
    ShieldAlert,
    ArrowLeft,
    FileQuestion
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import { DASHBOARDS } from "../tools/roles";
import BrandLogo from "../components/BrandLogo";

export default function ErrorPage({ status = 404 }) {

    const { user } = useAuth();

    const forbidden = status === 403;

    const Icon = forbidden
        ? ShieldAlert
        : FileQuestion;

    const destination = user
        ? DASHBOARDS[user.role] || "/"
        : "/";

    return (

        <main className="flex min-h-screen items-center justify-center bg-platelio-background p-6">

            <div className="w-full max-w-lg text-center">

                <BrandLogo variant="wordmark-dark" className="mx-auto mb-7 h-8 w-auto max-w-full" />

                <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-3xl bg-platelio-cream text-platelio-primary">

                    <Icon size={45} />

                </div>

                <h1 className="text-8xl font-black tracking-tight text-platelio-dark">

                    {status}

                </h1>

                <h2 className="mt-4 text-3xl font-bold">

                    {forbidden
                        ? "Accès interdit"
                        : "Page introuvable"}

                </h2>

                <p className="mx-auto mt-4 max-w-sm leading-7 text-stone-500">

                    {forbidden
                        ? "Vous ne disposez pas des permissions nécessaires pour accéder à cet espace."
                        : "La page que vous recherchez n'existe pas."}

                </p>

                <Link
                    to={destination}
                    className="mx-auto mt-8 inline-flex items-center gap-3 rounded-xl bg-platelio-dark px-7 py-3 font-semibold text-white transition hover:bg-platelio-primary"
                >

                    <ArrowLeft size={19} />

                    Retour à mon espace

                </Link>

            </div>

        </main>

    );
}