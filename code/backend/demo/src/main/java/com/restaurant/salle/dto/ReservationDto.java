package com.restaurant.salle.dto;

import com.restaurant.salle.model.Reservation;
import com.restaurant.salle.model.StatutReservation;
import java.time.LocalDateTime;

public record ReservationDto(long id, long clientId, Long tableId, LocalDateTime dateHeure, LocalDateTime fin,
        int nombrePersonnes, StatutReservation statut, String notes, String reference, java.math.BigDecimal fraisReservation,
        LocalDateTime arriveeAt, LocalDateTime departAt, Integer numeroTable) {
    public static ReservationDto from(Reservation r) {
        return from(r, null);
    }

    public static ReservationDto from(Reservation r, Integer numeroTable) {
        return new ReservationDto(r.id(), r.clientId(), r.tableId(), r.dateHeure(), r.fin(), r.nombrePersonnes(),
                r.statut(), r.notes(), r.reference(), r.fraisReservation(), r.arriveeAt(), r.departAt(), numeroTable);
    }
}
