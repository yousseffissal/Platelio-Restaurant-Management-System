package com.restaurant.client.dto;

import com.restaurant.client.model.CanalNotification;
import com.restaurant.client.model.Notification;
import java.time.LocalDateTime;

public record NotificationDto(long id, long clientId, Long livraisonId, LocalDateTime dateEnvoi, CanalNotification canal,
        String message) {
    public static NotificationDto from(Notification n) {
        return new NotificationDto(n.id(), n.clientId(), n.livraisonId(), n.dateEnvoi(), n.canal(), n.message());
    }
}
