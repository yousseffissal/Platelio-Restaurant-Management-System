package com.restaurant.salle.model;

public enum StatutReservation {
    EN_ATTENTE, CONFIRMEE, ARRIVEE, ANNULEE, HONOREE, NON_HONOREE, TERMINEE;

    public boolean peutPasserA(StatutReservation cible) {
        return switch (this) {
            case EN_ATTENTE -> cible == CONFIRMEE || cible == ANNULEE;
            case CONFIRMEE -> cible == ANNULEE || cible == ARRIVEE || cible == NON_HONOREE;
            case ARRIVEE -> cible == HONOREE || cible == ANNULEE || cible == NON_HONOREE;
            case HONOREE -> cible == TERMINEE;
            default -> false;
        };
    }

    /** Une réservation active bloque sa table. */
    public boolean estActive() {
        return this == EN_ATTENTE || this == CONFIRMEE || this == ARRIVEE || this == HONOREE;
    }
}
