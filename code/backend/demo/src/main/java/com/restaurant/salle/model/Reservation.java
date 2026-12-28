package com.restaurant.salle.model;

import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.ValidationException;
import java.time.Duration;
import java.time.LocalDateTime;

/** tableId est null tant qu'aucune table n'est attribuée. Durée supposée : 2 heures. */
public record Reservation(long id, long clientId, Long tableId, LocalDateTime dateHeure,
        int nombrePersonnes, StatutReservation statut, String notes, String reference, java.math.BigDecimal fraisReservation,
        LocalDateTime arriveeAt, LocalDateTime departAt) {
    public Reservation(long id, long clientId, Long tableId, LocalDateTime dateHeure, int nombrePersonnes,
            StatutReservation statut, String notes) {
        this(id, clientId, tableId, dateHeure, nombrePersonnes, statut, notes, "RES-"+java.util.UUID.randomUUID().toString()
                .replace("-", ""), java.math.BigDecimal.ZERO, null, null);
    }

    public static final Duration DUREE = Duration.ofHours(2);

    public Reservation {
        if (dateHeure == null || statut == null || nombrePersonnes <= 0)
            throw new ValidationException("Date, statut et nombre de personnes valides obligatoires");
    }

    public LocalDateTime fin() {
        return dateHeure.plus(DUREE);
    }

    /** Vrai si la réservation est active et recoupe le créneau [debut, fin[. */
    public boolean chevauche(LocalDateTime debut, LocalDateTime fin) {
        return statut.estActive() && dateHeure.isBefore(fin) && debut.isBefore(fin());
    }

    public Reservation avecStatut(StatutReservation cible) {
        if (!statut.peutPasserA(cible))
            throw new BusinessException("Transition interdite : " + statut + " vers " + cible);
        return new Reservation(id, clientId, tableId, dateHeure, nombrePersonnes, cible, notes, reference,
                fraisReservation, cible == StatutReservation.ARRIVEE ? LocalDateTime.now() : arriveeAt, cible == StatutReservation.TERMINEE ? LocalDateTime.now() : departAt);
    }

    public Reservation avecTable(Long table) {
        if (!statut.estActive()) throw new BusinessException("Réservation terminée ou annulée");
        return new Reservation(id, clientId, table, dateHeure, nombrePersonnes, statut, notes, reference,
                fraisReservation, arriveeAt, departAt);
    }
}
