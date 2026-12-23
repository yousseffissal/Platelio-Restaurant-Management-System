package com.restaurant.client.model;

import java.time.LocalDateTime;

public record SessionClient(long id, long clientId, String jti, LocalDateTime dateCreation,
                            LocalDateTime dateExpiration, LocalDateTime dateRevocation) {
    public boolean activeA(LocalDateTime maintenant) {
        return dateRevocation == null && !dateCreation.isAfter(maintenant)
                && dateExpiration.isAfter(maintenant);
    }
}
