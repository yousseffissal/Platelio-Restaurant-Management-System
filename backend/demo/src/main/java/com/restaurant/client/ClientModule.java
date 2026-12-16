package com.restaurant.client;

import com.restaurant.client.dao.ClientDao;
import com.restaurant.client.dao.NotificationDao;
import com.restaurant.client.handler.ClientHandler;
import com.restaurant.client.service.ClientService;
import com.restaurant.client.service.NotificationService;
import com.restaurant.core.AppContext;
import com.restaurant.core.Module;

public class ClientModule implements Module {
    public void createServices(AppContext ctx) {
        ClientService clients = new ClientService(new ClientDao(ctx.database()), ctx.database());
        ctx.register(ClientService.class, clients);
        ctx.register(NotificationService.class, new NotificationService(new NotificationDao(ctx.database()), clients));
    }
    public void registerRoutes(AppContext ctx) {
        new ClientHandler(ctx.router(), ctx.get(ClientService.class), ctx.get(NotificationService.class));
        // À brancher quand LivraisonStatutChangeEvent existera :
        // ctx.eventBus().subscribeSafe(LivraisonStatutChangeEvent.class, e -> notifications.envoyer(...));
    }
}
