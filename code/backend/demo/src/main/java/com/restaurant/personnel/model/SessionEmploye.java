package com.restaurant.personnel.model;

import java.time.LocalDateTime;

/** Les dates sont enregistrées en UTC. Le JWT complet n'est jamais stocké. */
public record SessionEmploye(
        long id, long employeId, String jti,
        LocalDateTime dateCreation, LocalDateTime dateExpiration,
        LocalDateTime dateRevocation, String userAgent) {

    public boolean activeA(LocalDateTime instant) {
        return dateRevocation == null
                && !dateCreation.isAfter(instant)
                && dateExpiration.isAfter(instant);
    }
}
