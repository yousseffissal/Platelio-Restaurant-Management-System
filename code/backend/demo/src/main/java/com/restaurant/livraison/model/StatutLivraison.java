package com.restaurant.livraison.model;

/** Statuts définis par schemas.sql. ASSIGNEE est produit par l'affectation d'un livreur. */
public enum StatutLivraison {
    EN_ATTENTE,
    ASSIGNEE,
    RECUPEREE,
    EN_ROUTE,
    LIVREE,
    ECHOUEE;

    public boolean estFinale() {
        return this == LIVREE || this == ECHOUEE;
    }

    public boolean peutPasserA(StatutLivraison cible) {
        if (cible == null || this == cible || estFinale()) {
            return false;
        }
        return switch (this) {
            case EN_ATTENTE -> cible == ASSIGNEE;
            case ASSIGNEE -> cible == RECUPEREE || cible == ECHOUEE;
            case RECUPEREE -> cible == EN_ROUTE || cible == ECHOUEE;
            case EN_ROUTE -> cible == LIVREE || cible == ECHOUEE;
            case LIVREE, ECHOUEE -> false;
        };
    }
}
