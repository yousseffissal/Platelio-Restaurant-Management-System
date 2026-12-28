import { Navigate, Outlet } from "react-router-dom";
import { STAFF_LOGIN } from "../routers/router";

import { BrandLoader } from "./BrandLogo";

import { useAuth } from "../context/AuthContext";

export default function PrivateRoute() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <BrandLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to={STAFF_LOGIN} replace />;
  }

  return <Outlet />;
}
