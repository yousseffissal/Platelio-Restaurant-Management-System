package com.restaurant.personnel.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.personnel.dto.LoginRequest;
import com.restaurant.personnel.service.AuthService;

public class AuthHandler {
    //login 
    public AuthHandler(Router r, AuthService service) {
        r.post("/api/auth/login", Role.PUBLIC, c -> {
            LoginRequest req = c.body(LoginRequest.class);
            req.validate();
            c.json(service.login(req));
        });
        r.get("/api/auth/me", Role.TOUS, c -> c.json(service.moi(c.currentUser().id())));
    }
}
