import { useState, useEffect } from "react";

import { AuthContext } from "./AuthContext";

import api from "../api/axios";

import ENDPOINTS from "../tools/Endpoints";

export default function AuthProvider({ children }) {

    const [user, setUser] = useState(null);

    const [permissions, setPermissions] = useState([]);

    const [loading, setLoading] = useState(true);

    useEffect(() => {

        let active = true;

        async function fetchUser() {

            const token =
                sessionStorage.getItem("platelio_token");

            if (!token) {
                if (active) setLoading(false);
                return;
            }

            try {

                const response = await api.get(
                    ENDPOINTS.AUTH.ME
                );

                if (!active) return;

                setUser(response.data.profil);

                setPermissions(
                    response.data.permissions || []
                );

            } catch {

                if (!active) return;

                sessionStorage.removeItem("platelio_token");

                setUser(null);
                setPermissions([]);

            } finally {

                if (active) setLoading(false);

            }
        }

        fetchUser();

        return () => {
            active = false;
        };

    }, []);

    async function login(formData) {

        const response = await api.post(
            ENDPOINTS.AUTH.LOGIN,
            formData
        );

        const { token, profil } = response.data;

        sessionStorage.setItem(
            "platelio_token",
            token
        );

        try {

            const me = await api.get(
                ENDPOINTS.AUTH.ME
            );

            setUser(me.data.profil);

            setPermissions(
                me.data.permissions || []
            );

            return me.data.profil;

        } catch (error) {

            sessionStorage.removeItem("platelio_token");

            setUser(null);
            setPermissions([]);

            throw error;

        }
    }

    function logout() {

        sessionStorage.removeItem("platelio_token");

        setUser(null);

        setPermissions([]);

    }

    return (

        <AuthContext.Provider value={{
            user,
            permissions,
            loading,
            login,
            logout,
            isAuthenticated: Boolean(user)
        }}>

            {children}

        </AuthContext.Provider>

    );
}