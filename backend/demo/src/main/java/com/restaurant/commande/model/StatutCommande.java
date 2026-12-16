package com.restaurant.commande.model;

public enum StatutCommande {
    EN_ATTENTE,
    CONFIRMEE,
    EN_PREPARATION,
    PRETE,
    SERVIE,
    EN_LIVRAISON,
    LIVREE,
    PAYEE,
    ANNULEE;

    public boolean estFinale() {
        return this == PAYEE || this == ANNULEE;
    }

    public boolean peutPasserA(StatutCommande cible) {
        if (cible == null || this == cible || estFinale()) {
            return false;
        }
        return switch (this) {
            case EN_ATTENTE -> cible == CONFIRMEE || cible == EN_PREPARATION || cible == ANNULEE;
            case CONFIRMEE -> cible == EN_PREPARATION || cible == ANNULEE;
            case EN_PREPARATION -> cible == PRETE || cible == ANNULEE;
            case PRETE -> cible == SERVIE || cible == EN_LIVRAISON || cible == LIVREE || cible == PAYEE;
            case SERVIE, LIVREE -> cible == PAYEE;
            case EN_LIVRAISON -> cible == LIVREE || cible == ANNULEE;
            case PAYEE, ANNULEE -> false;
        };
    }
}