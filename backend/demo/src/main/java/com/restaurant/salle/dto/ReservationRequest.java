package com.restaurant.salle.dto;

import com.restaurant.core.exception.ValidationException;
import java.time.LocalDateTime;

public record ReservationRequest(long clientId, Long tableId, LocalDateTime dateHeure, int nombrePersonnes, String notes) {
    public void validate() {
        if (clientId <= 0 || dateHeure == null || nombrePersonnes <= 0)
            throw new ValidationException("Client, date et nombre de personnes valides obligatoires");
    }
}
