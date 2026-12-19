const API = "/api";

const ENDPOINTS = {

    CORE: {
        HEALTH: `${API}/sante`,
        DEMO_ME: `${API}/demo/moi`,
    },

    AUTH: {
        LOGIN: `${API}/auth/login`,
        ME: `${API}/auth/me`,
        LOGOUT: `${API}/auth/logout`,
        SESSIONS: `${API}/auth/sessions`,
        REVOKE_SESSION: (id) => `${API}/auth/sessions/${id}`,
    },

    EMPLOYES: {
        GET_ALL: `${API}/employes`,

        GET_ONE: (id) =>
            `${API}/employes/${id}`,

        CREATE: `${API}/employes`,

        UPDATE: (id) =>
            `${API}/employes/${id}`,

        ACTIVATION: (id) =>
            `${API}/employes/${id}/activation`,

        SESSIONS: (id) => `${API}/employes/${id}/sessions`,
        REVOKE_SESSION: (id, sessionId) =>
            `${API}/employes/${id}/sessions/${sessionId}`,
    },

    PLANNING: {
        GET_ALL: `${API}/planning`,

        MY_PLANNING: `${API}/planning/mon-planning`,

        CREATE: `${API}/planning`,

        UPDATE: (id) =>
            `${API}/planning/${id}`,

        DELETE: (id) =>
            `${API}/planning/${id}`,
    },

    JOURNAL: {
        GET_ALL: `${API}/journal`,
    },

};

export default ENDPOINTS;