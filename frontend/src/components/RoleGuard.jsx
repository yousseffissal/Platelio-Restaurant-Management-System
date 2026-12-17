import { useAuth } from "../context/AuthContext";

import ErrorPage from "../pages/ErrorPage";

export default function RoleGuard({
    allowedRoles = [],
    children
}) {

    const { user } = useAuth();

    if (!user || !allowedRoles.includes(user.role)) {

        return <ErrorPage status={403} />;

    }

    return children;

}