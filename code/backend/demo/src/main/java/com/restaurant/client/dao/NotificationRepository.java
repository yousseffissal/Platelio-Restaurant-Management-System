package com.restaurant.client.dao;

import com.restaurant.client.model.Notification;
import java.util.List;

public interface NotificationRepository {
    long creer(Notification n);
    List<Notification> parClient(long clientId);
}
