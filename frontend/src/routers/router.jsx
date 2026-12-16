import { createBrowserRouter } from "react-router-dom";

import Login from "../pages/Login";
import ErrorPage from "../pages/ErrorPage";

import PrivateRoute from "../components/PrivateRoute";
import RoleGuard from "../components/RoleGuard";

import AdminDashboard from "../dashboards/admin/pages/AdminDashboard";

import ServeurDashboard from "../dashboards/serveur/pages/ServeurDashboard";

import CuisinierDashboard from "../dashboards/cuisinier/pages/CuisinierDashboard";

import CaissierDashboard from "../dashboards/caissier/pages/CaissierDashboard";

import LivreurDashboard from "../dashboards/livreur/pages/LivreurDashboard";

import { ROLES, DASHBOARDS } from "../tools/roles";

const router = createBrowserRouter([

    {
        path: "/",
        element: <Login />,
    },

    {
        element: <PrivateRoute />,

        children: [

            {
                path: DASHBOARDS[ROLES.ADMIN],

                element: (

                    <RoleGuard allowedRoles={[ROLES.ADMIN]}>

                        <AdminDashboard />

                    </RoleGuard>

                ),

                children: []
            },

            {
                path: DASHBOARDS[ROLES.SERVEUR],

                element: (

                    <RoleGuard allowedRoles={[ROLES.SERVEUR]}>

                        <ServeurDashboard />

                    </RoleGuard>

                ),

                children: []
            },

            {
                path: DASHBOARDS[ROLES.CUISINIER],

                element: (

                    <RoleGuard allowedRoles={[ROLES.CUISINIER]}>

                        <CuisinierDashboard />

                    </RoleGuard>

                ),

                children: []
            },

            {
                path: DASHBOARDS[ROLES.CAISSIER],

                element: (

                    <RoleGuard allowedRoles={[ROLES.CAISSIER]}>

                        <CaissierDashboard />

                    </RoleGuard>

                ),

                children: []
            },

            {
                path: DASHBOARDS[ROLES.LIVREUR],

                element: (

                    <RoleGuard allowedRoles={[ROLES.LIVREUR]}>

                        <LivreurDashboard />

                    </RoleGuard>

                ),

                children: []
            }

        ]
    },

    {
        path: "*",
        element: <ErrorPage status={404} />
    }

]);

export default router;