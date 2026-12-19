package com.restaurant.client.handler;

import com.restaurant.client.dto.ClientInscriptionRequest;
import com.restaurant.client.dto.ClientLoginRequest;
import com.restaurant.client.service.ClientAuthService;
import com.restaurant.core.Role;
import com.restaurant.core.Router;

public class ClientAuthHandler {
    public ClientAuthHandler(Router r, ClientAuthService auth) {
        r.post("/api/client/auth/register", Role.PUBLIC, c -> {
            c.noStore();
            c.status(201).json(auth.inscrire(c.body(ClientInscriptionRequest.class)));
        });

        r.post("/api/client/auth/login", Role.PUBLIC, c -> {
            c.noStore();
            c.json(auth.login(c.body(ClientLoginRequest.class)));
        });

        r.get("/api/client/auth/me", Role.CLIENT,
                c -> c.noStore().json(auth.moi(c.currentUser().id())));

        r.post("/api/client/auth/logout", Role.CLIENT, c -> {
            auth.deconnecter(c.currentUser().id(), c.currentSessionJti());
            c.noStore().noContent();
        });
    }
}
