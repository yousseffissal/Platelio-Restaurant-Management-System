package com.restaurant.client.dao;

import com.restaurant.client.model.CanalNotification;
import com.restaurant.client.model.Notification;
import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import java.time.LocalDateTime;
import java.util.List;

public class NotificationDao extends GenericDao<Notification, Long> implements NotificationRepository {
    public NotificationDao(Database db) {
        super(db, "notification", rs -> new Notification(rs.getLong("id"), rs.getLong("client_id"),
                rs.getObject("livraison_id", Long.class), rs.getObject("date_envoi", LocalDateTime.class),
                CanalNotification.valueOf(rs.getString("canal")), rs.getString("message")));
    }

    public long creer(Notification n) {
        return insert("INSERT INTO notification (client_id, livraison_id, date_envoi, canal, message) VALUES (?,?,?,?,?)",
                n.clientId(), n.livraisonId(), n.dateEnvoi(), n.canal().name(), n.message());
    }

    public List<Notification> parClient(long clientId) {
        return query("SELECT * FROM notification WHERE client_id = ? ORDER BY date_envoi DESC LIMIT 200",
                clientId);
    }
}
