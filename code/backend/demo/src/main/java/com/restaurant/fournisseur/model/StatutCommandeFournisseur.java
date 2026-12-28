package com.restaurant.fournisseur.model;

public enum StatutCommandeFournisseur {
    BROUILLON, ENVOYEE, PARTIELLEMENT_RECUE, RECUE, ANNULEE;

    public boolean peutPasserA(StatutCommandeFournisseur cible) {
        return switch (this) {
            case BROUILLON -> cible == ENVOYEE || cible == ANNULEE;
            case ENVOYEE -> cible == PARTIELLEMENT_RECUE || cible == RECUE || cible == ANNULEE;
            case PARTIELLEMENT_RECUE -> cible == PARTIELLEMENT_RECUE || cible == RECUE;
            default -> false;
        };
    }

    public boolean peutRecevoir() {
        return this == ENVOYEE || this == PARTIELLEMENT_RECUE;
    }
}
