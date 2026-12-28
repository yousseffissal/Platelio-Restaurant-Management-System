package com.restaurant.client.handler;

import com.restaurant.client.dto.ClientDto;
import com.restaurant.client.dto.ClientRequest;
import com.restaurant.client.dto.NotificationDto;
import com.restaurant.client.service.ClientService;
import com.restaurant.client.service.NotificationService;
import com.restaurant.core.Role;
import com.restaurant.core.Router;
import java.util.Set;

public class ClientHandler {
    public ClientHandler(Router r, ClientService clients, NotificationService notifications) {
        Set<Role> acces = Set.of(Role.SERVEUR, Role.CAISSIER, Role.RESPONSABLE);
        r.get("/api/clients", acces, c -> c.json(clients.rechercher(c.queryParam("q")).stream().map(ClientDto::from).toList()));
        //creation d un client
        r.post("/api/clients", acces, c -> {
            ClientRequest q = c.body(ClientRequest.class);
            q.validate();
            c.status(201).json(ClientDto.from(clients.creer(q)));
        });
        r.get("/api/clients/{id}", acces, c -> c.json(ClientDto.from(clients.getById(c.pathLong("id")))));
        r.put("/api/clients/{id}", acces, c -> {
            ClientRequest q = c.body(ClientRequest.class);
            q.validate();
            c.json(ClientDto.from(clients.modifier(c.pathLong("id"), q)));
        });
        r.get("/api/clients/{id}/notifications", Role.RESPONSABLE,
                c -> c.json(notifications.parClient(c.pathLong("id")).stream().map(NotificationDto::from).toList()));
        // GET /api/clients/{id}/commandes : à ajouter avec CommandeService (module commande)
    }
}
