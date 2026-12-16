import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ROLE_ROUTES } from "../tools/roles";
import ErrorPage from "../pages/ErrorPage";

export default function AuthRedirect({ children }) {

    const { user, loading, isAuthenticated } = useAuth();

    if (loading) {

        return (

            <div className="flex min-h-screen items-center justify-center">

                <div className="h-10 w-10 animate-spin rounded-full border-4 border-platelio-peach border-t-platelio-primary" />

            </div>

        );
    }

    if (isAuthenticated) {

        const destination = ROLE_ROUTES[user.role];

        if (!destination) {

            return (

                <ErrorPage
                    status={403}
                    title="Rôle non autorisé"
                    message="Votre compte ne dispose pas d'un espace de travail."
                />

            );
        }

        return <Navigate to={destination} replace />;
    }

    return children;
}