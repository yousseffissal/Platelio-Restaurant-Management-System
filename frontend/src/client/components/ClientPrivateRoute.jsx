import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useClientAuth } from "../context/ClientAuthContext";
import { CLIENT_ROUTES as R } from "../../routers/router";
import { ErrorState, LoadingState } from "./ClientUI";
import { page } from "../clientStyles";

export default function ClientPrivateRoute() {
  const { profile, loading, error, retry } = useClientAuth();
  const location = useLocation();
  if (loading)
    return (
      <div className={page}>
        <LoadingState text="Vérification de votre session…" />
      </div>
    );
  if (error)
    return (
      <div className={page}>
        <ErrorState message={error} onRetry={retry} />
      </div>
    );
  // Retour à la page demandée après une connexion réussie.
  if (!profile)
    return (
      <Navigate
        to={R.LOGIN}
        replace
        state={{ returnTo: location.pathname + location.search }}
      />
    );
  return <Outlet />;
}
