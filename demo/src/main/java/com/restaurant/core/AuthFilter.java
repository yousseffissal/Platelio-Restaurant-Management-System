package com.restaurant.core;

import com.restaurant.core.exception.*;
import java.util.Set;

public class AuthFilter {
    private final JwtService jwt;
    public AuthFilter(JwtService jwt) { this.jwt = jwt; }
    //verifcation des role
    public void check(Context ctx, Set<Role> roles) {
        if (roles.contains(Role.PUBLIC)) return;
        String header = ctx.header("Authorization");
        if (header == null || !header.startsWith("Bearer ")) throw new UnauthorizedException("Authentification requise");
        AuthUser user = jwt.verify(header.substring(7));
        if (!roles.contains(Role.TOUS) && !roles.contains(user.role())) throw new ForbiddenException("Accès refusé");
        ctx.currentUser(user);
    }
}
