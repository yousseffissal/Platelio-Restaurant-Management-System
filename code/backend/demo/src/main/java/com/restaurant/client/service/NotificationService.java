package com.restaurant.client.service;

import com.restaurant.client.dao.NotificationRepository;
import com.restaurant.client.model.CanalNotification;
import com.restaurant.client.model.Notification;
import java.util.List;

public class NotificationService {
    private final NotificationRepository repo;
    private final ClientService clients;

    public NotificationService(NotificationRepository repo, ClientService clients) {
        this.repo = repo;
        this.clients = clients;
    }

    /** L'envoi réel (SMS, email) est simulé par un message console. */
    public Notification envoyer(long clientId, CanalNotification canal, String message, Long livraisonId) {
        clients.getById(clientId);
        Notification n = Notification.creer(clientId, livraisonId, canal, message);
        long id = repo.creer(n);
        System.out.println("[" + canal + "] client " + clientId + " : " + message);
        return new Notification(id, clientId, livraisonId, n.dateEnvoi(), canal, message);
    }

    public List<Notification> parClient(long clientId) {
        clients.getById(clientId);
        return repo.parClient(clientId);
    }
}
