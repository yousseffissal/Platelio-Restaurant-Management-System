package com.restaurant.livraison.model;

public enum StatutLivraison {
    EN_ATTENTE,
    ASSIGNEE,
    EN_COURS,
    LIVREE,
    ECHOUEE,
    ANNULEE;

    public boolean estFinale() {
        return this == LIVREE || this == ECHOUEE || this == ANNULEE;
    }

    public boolean peutPasserA(StatutLivraison cible) {
        if (cible == null || this == cible || estFinale()) {
            return false;
        }
        return switch (this) {
            case EN_ATTENTE -> cible == ASSIGNEE || cible == ANNULEE;
            case ASSIGNEE -> cible == EN_COURS || cible == ANNULEE;
            case EN_COURS -> cible == LIVREE || cible == ECHOUEE || cible == ANNULEE;
            case LIVREE, ECHOUEE, ANNULEE -> false;
        };
    }
}