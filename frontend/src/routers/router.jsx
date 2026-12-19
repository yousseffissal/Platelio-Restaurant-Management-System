import { createBrowserRouter } from "react-router-dom";

import Login from "../pages/Login";
import ErrorPage from "../pages/ErrorPage";

import PrivateRoute from "../components/PrivateRoute";
import RoleGuard from "../components/RoleGuard";

import { ROLES, DASHBOARDS } from "../tools/roles";

// Admin Dashboard
import AdminDashboard from "../dashboards/admin/pages/AdminDashboard";
import Overview from "../dashboards/admin/pages/Overview";
import Employees from "../dashboards/admin/pages/Employees";
import Planning from "../dashboards/admin/pages/Planning";
import Journal from "../dashboards/admin/pages/Journal";
import Sessions from "../dashboards/admin/pages/Sessions";
import Products from "../dashboards/admin/pages/Products";
import Categories from "../dashboards/admin/pages/Categories";

// Employee Dashboards
import ServeurDashboard from "../dashboards/serveur/pages/ServeurDashboard";
import CuisinierDashboard from "../dashboards/cuisinier/pages/CuisinierDashboard";
import CaissierDashboard from "../dashboards/caissier/pages/CaissierDashboard";
import LivreurDashboard from "../dashboards/livreur/pages/LivreurDashboard";

const router = createBrowserRouter([

    {
        path: "/",
        element: <Login />,
    },

    {
        element: <PrivateRoute />,

        children: [

            // ADMIN
            {
                path: DASHBOARDS[ROLES.ADMIN],

                element: (
                    <RoleGuard allowedRoles={[ROLES.ADMIN]}>
                        <AdminDashboard />
                    </RoleGuard>
                ),

                children: [

                    {
                        index: true,
                        element: <Overview />
                    },

                    {
                        path: "employes",
                        element: <Employees />
                    },

                    {
                        path: "planning",
                        element: <Planning />
                    },

                    {
                        path: "journal",
                        element: <Journal />
                    },

                    {
                        path: "sessions",
                        element: <Sessions />
                    },

                    {
                        path: "produits",
                        element: <Products />
                    },

                    {
                        path: "categories",
                        element: <Categories />
                    },

                    {
                        path: "*",
                        element: <ErrorPage status={404} />
                    }

                ]
            },

            // SERVEUR
            {
                path: DASHBOARDS[ROLES.SERVEUR],

                element: (
                    <RoleGuard allowedRoles={[ROLES.SERVEUR]}>
                        <ServeurDashboard />
                    </RoleGuard>
                ),

                children: []
            },

            // CUISINIER
            {
                path: DASHBOARDS[ROLES.CUISINIER],

                element: (
                    <RoleGuard allowedRoles={[ROLES.CUISINIER]}>
                        <CuisinierDashboard />
                    </RoleGuard>
                ),

                children: []
            },

            // CAISSIER
            {
                path: DASHBOARDS[ROLES.CAISSIER],

                element: (
                    <RoleGuard allowedRoles={[ROLES.CAISSIER]}>
                        <CaissierDashboard />
                    </RoleGuard>
                ),

                children: []
            },

            // LIVREUR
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