package com.restaurant.core;

import com.restaurant.core.exception.*;
import java.util.Set;

public class AuthFilter {

    private final JwtService jwt;
    private final AuthUserResolver resolver;

    public AuthFilter(
            JwtService jwt,
            AuthUserResolver resolver) {

        this.jwt = jwt;
        this.resolver = resolver;
    }

    public void check(Context ctx, Set<Role> roles) {

        if (roles.contains(Role.PUBLIC)) return;

        String header = ctx.header("Authorization");

        if (header == null || !header.startsWith("Bearer ")) {

            throw new UnauthorizedException(
                "Authentification requise"
            );
        }

        // Vérification du token
        AuthUser tokenUser = jwt.verify(
            header.substring(7)
        );

        // Vérification du compte actuel
        AuthUser currentUser = resolver.resolve(
            tokenUser.id()
        );

        // Vérification du rôle actuel
        if (tokenUser.role() != currentUser.role()) {

            throw new UnauthorizedException(
                "Rôle modifié, veuillez vous reconnecter"
            );
        }

        // Vérification des droits d'accès
        if (!roles.contains(Role.TOUS)
                && !roles.contains(currentUser.role())) {

            throw new ForbiddenException(
                "Accès refusé"
            );
        }

        ctx.currentUser(currentUser);
    }
}