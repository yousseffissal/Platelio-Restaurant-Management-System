import { RouterProvider } from "react-router-dom";

import AuthProvider from "./context/AuthProvider";

import router from "./routers/router";

export default function App() {

    return (

        <AuthProvider>

            <RouterProvider router={router} />

        </AuthProvider>

    );
}