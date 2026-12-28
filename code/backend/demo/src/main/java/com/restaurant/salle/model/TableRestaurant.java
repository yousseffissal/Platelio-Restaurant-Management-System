package com.restaurant.salle.model;

import com.restaurant.core.exception.ValidationException;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.Objects;

public record TableRestaurant(long id, int numero, int capacite, String localisation, StatutTable statut,
        java.math.BigDecimal supplementReservation, TypeUtilisationTable typeUtilisation) {
    public TableRestaurant(long id, int numero, int capacite, String localisation, StatutTable statut) {
        this(id, numero, capacite, localisation, statut, java.math.BigDecimal.ZERO, TypeUtilisationTable.SANS_RESERVATION);
    }

    public TableRestaurant(long id, int numero, int capacite, String localisation, StatutTable statut, java.math.BigDecimal supplementReservation) {
        this(id, numero, capacite, localisation, statut, supplementReservation, TypeUtilisationTable.SANS_RESERVATION);
    }

    public boolean reservable() {
        return typeUtilisation == TypeUtilisationTable.AVEC_RESERVATION;
    }

    public TableRestaurant {
        if (numero <= 0 || capacite <= 0 || statut == null || typeUtilisation == null)
            throw new ValidationException("Numéro, capacité et statut valides obligatoires");
    }

    public boolean peutAccueillir(int personnes) {
        return capacite >= personnes;
    }

    /** Libre sur le créneau : en service et sans réservation active de cette table qui le recoupe. */
    public boolean estDisponiblePour(LocalDateTime debut, LocalDateTime fin, Collection<Reservation> reservations) {
        if (!fin.isAfter(debut)) throw new ValidationException("Créneau invalide");
        return reservable() && statut != StatutTable.HORS_SERVICE && reservations.stream()
                .noneMatch(r -> Objects.equals(r.tableId(), id) && r.chevauche(debut, fin));
    }

    public TableRestaurant avecStatut(StatutTable nouveau) {
        return new TableRestaurant(id, numero, capacite, localisation, nouveau, supplementReservation, typeUtilisation);
    }
}
