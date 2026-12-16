package com.restaurant.client.model;

import com.restaurant.core.exception.ValidationException;
import java.time.LocalDateTime;

/** livraisonId est null quand la notification ne vient pas d'une livraison. */
public record Notification(long id, long clientId, Long livraisonId, LocalDateTime dateEnvoi,
                           CanalNotification canal, String message) {
    public Notification {
        if (canal == null || message == null || message.isBlank())
            throw new ValidationException("Canal et message obligatoires");
    }
    /** Nouvelle notification (id 0 : attribué par la base), envoyée maintenant. */
    public static Notification creer(long clientId, Long livraisonId, CanalNotification canal, String message) {
        return new Notification(0, clientId, livraisonId, LocalDateTime.now(), canal, message);
    }
}
