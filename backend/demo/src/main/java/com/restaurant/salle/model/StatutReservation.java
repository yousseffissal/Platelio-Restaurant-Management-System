package com.restaurant.salle.model;

public enum StatutReservation {
    EN_ATTENTE, CONFIRMEE, ANNULEE, HONOREE, NON_HONOREE;

    public boolean peutPasserA(StatutReservation cible) {
        return switch (this) {
            case EN_ATTENTE -> cible == CONFIRMEE || cible == ANNULEE;
            case CONFIRMEE -> cible == ANNULEE || cible == HONOREE || cible == NON_HONOREE;
            default -> false;
        };
    }
    /** Une réservation active bloque sa table. */
    public boolean estActive() { return this == EN_ATTENTE || this == CONFIRMEE; }
}
