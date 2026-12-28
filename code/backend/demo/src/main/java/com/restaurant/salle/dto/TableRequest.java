package com.restaurant.salle.dto;

import com.restaurant.core.exception.ValidationException;
import com.restaurant.salle.model.TypeUtilisationTable;

public record TableRequest(int numero, int capacite, String localisation, java.math.BigDecimal supplementReservation,
        TypeUtilisationTable typeUtilisation) {
    public TableRequest(int numero, int capacite, String localisation) {
        this(numero, capacite, localisation, java.math.BigDecimal.ZERO, TypeUtilisationTable.SANS_RESERVATION);
    }

    public java.math.BigDecimal supplement() {
        return supplementReservation == null ? java.math.BigDecimal.ZERO : supplementReservation;
    }

    public void validate() {
        if (typeUtilisation == null) throw new ValidationException("Type d’utilisation obligatoire");
        if (typeUtilisation == TypeUtilisationTable.SANS_RESERVATION && supplement().signum() != 0) throw new ValidationException("Aucun supplément pour une table sans réservation");
        if (supplement().signum()<0 || supplement().compareTo(new java.math.BigDecimal("999999.99"))>0 || supplement().scale()>2) throw new ValidationException("Supplément invalide");
        if (numero <= 0 || capacite <= 0 || capacite > 50) throw new ValidationException("Numéro et capacité doivent être positifs");
    }
}
