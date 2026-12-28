package com.restaurant.personnel.dto;

import com.restaurant.personnel.model.SessionEmploye;
import java.time.ZoneOffset;

/** Aucun JWT ou jti n'est exposé dans les réponses de gestion de sessions. */
public record SessionDto(long id, long employeId, String dateCreation,
        String dateExpiration, String userAgent, boolean courante) {

    public static SessionDto from(SessionEmploye s, String currentJti) {
        return new SessionDto(s.id(), s.employeId(),
                s.dateCreation().toInstant(ZoneOffset.UTC).toString(),
                s.dateExpiration().toInstant(ZoneOffset.UTC).toString(),
                s.userAgent(), s.jti().equals(currentJti));
    }
}
