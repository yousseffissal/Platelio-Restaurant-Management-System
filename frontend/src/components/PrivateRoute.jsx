import { Navigate, Outlet } from "react-router-dom";

import { LoaderCircle } from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function PrivateRoute() {

    const { isAuthenticated, loading } = useAuth();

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

    if (!isAuthenticated) {

        return <Navigate to="/" replace />;

    }

    return <Outlet />;

}