export const ROLES = {
    ADMIN: "RESPONSABLE",
    SERVEUR: "SERVEUR",
    CUISINIER: "CUISINIER",
    CAISSIER: "CAISSIER",
    LIVREUR: "LIVREUR",
};

export const DASHBOARDS = {

    [ROLES.ADMIN]: "/admin",

    [ROLES.SERVEUR]: "/employee/serveur",

    [ROLES.CUISINIER]: "/employee/cuisinier",

    [ROLES.CAISSIER]: "/employee/caissier",

    [ROLES.LIVREUR]: "/employee/livreur",

};

export const ROLE_LABELS = {

    [ROLES.ADMIN]: "Responsable",

    [ROLES.SERVEUR]: "Serveur",

    [ROLES.CUISINIER]: "Cuisinier",

    [ROLES.CAISSIER]: "Caissier",

    [ROLES.LIVREUR]: "Livreur",

};