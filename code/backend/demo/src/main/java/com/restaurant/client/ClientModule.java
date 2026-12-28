package com.restaurant.client;

import com.restaurant.client.dao.ClientDao;
import com.restaurant.client.dao.CompteClientDao;
import com.restaurant.client.dao.SessionClientDao;
import com.restaurant.client.dao.NotificationDao;
import com.restaurant.client.handler.ClientHandler;
import com.restaurant.client.handler.ClientAuthHandler;
import com.restaurant.client.service.ClientAuthService;
import com.restaurant.client.service.ClientService;
import com.restaurant.client.service.NotificationService;
import com.restaurant.core.AppContext;
import com.restaurant.core.Module;
import com.restaurant.core.ClientAuthResolver;
import java.util.concurrent.TimeUnit;

/** Assemble les services des comptes et notifications clients. */
public class ClientModule implements Module {
    public void createServices(AppContext ctx) {
        ClientService clients = new ClientService(new ClientDao(ctx.database()), ctx.database());
        ctx.register(ClientService.class, clients);
        ClientAuthService auth = new ClientAuthService(clients, new CompteClientDao(ctx.database()),
                new SessionClientDao(ctx.database()), ctx.jwtService(), ctx.database());
        ctx.register(ClientAuthService.class, auth);
        ctx.register(ClientAuthResolver.class, auth);
        ctx.scheduler().every(1, TimeUnit.HOURS, auth::purger);
        ctx.register(NotificationService.class, new NotificationService(new NotificationDao(ctx.database()),
                clients));
    }

    public void registerRoutes(AppContext ctx) {
        new ClientAuthHandler(ctx.router(), ctx.get(ClientAuthService.class));
        new ClientHandler(ctx.router(), ctx.get(ClientService.class), ctx.get(NotificationService.class));
        // À brancher quand LivraisonStatutChangeEvent existera :
        // ctx.eventBus().subscribeSafe(LivraisonStatutChangeEvent.class, e -> notifications.envoyer(...));
    }
}
