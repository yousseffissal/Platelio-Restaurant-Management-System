package com.restaurant.salle.dao;

import com.restaurant.salle.model.Reservation;
import com.restaurant.salle.model.StatutReservation;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ReservationRepository {
    Optional<Reservation> findById(Long id);
    List<Reservation> lister(LocalDate date, StatutReservation statut);
    /** Réservations actives qui recoupent le créneau. */
    List<Reservation> actives(LocalDateTime debut, LocalDateTime fin);
    Optional<Reservation> parReference(String reference);
    List<Reservation> pourClient(long clientId);
    Optional<Reservation> visite(long tableId);
    long creer(Reservation r);
    void mettreAJour(Reservation r);
}
