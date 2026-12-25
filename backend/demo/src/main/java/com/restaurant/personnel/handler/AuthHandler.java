package com.restaurant.personnel.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.personnel.dto.LoginRequest;
import com.restaurant.personnel.service.AuthService;
import com.restaurant.personnel.service.SessionService;

public class AuthHandler {
    public AuthHandler(Router r, AuthService service, SessionService sessions) {
        r.post("/api/auth/login", Role.PUBLIC, c -> {
            LoginRequest req = c.body(LoginRequest.class);
            req.validate();
            c.json(service.login(req, c.header("User-Agent")));
        });

        r.get("/api/auth/me", Role.TOUS,
                c -> c.json(service.moi(c.currentUser().id())));

        r.post("/api/auth/logout", Role.TOUS, c -> {
            sessions.deconnecter(c.currentUser().id(), c.currentSessionJti());
            c.noContent();
        });

        r.get("/api/auth/sessions", Role.TOUS,
                c -> c.json(sessions.lister(c.currentUser().id(), c.currentSessionJti())));

        r.delete("/api/auth/sessions/{id}", Role.TOUS, c -> {
            sessions.revoquer(c.pathLong("id"), c.currentUser().id(), c.currentUser().id());
            c.noContent();
        });
    }
}
