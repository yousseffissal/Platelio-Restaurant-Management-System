package com.restaurant.core;

import com.restaurant.core.exception.ForbiddenException;
import com.restaurant.core.exception.UnauthorizedException;
import java.util.Set;

public class AuthFilter {
    private final JwtService jwt;
    private final AuthUserResolver resolver;
    private final AuthSessionValidator sessions;

    public AuthFilter(JwtService jwt, AuthUserResolver resolver, AuthSessionValidator sessions) {
        this.jwt = jwt;
        this.resolver = resolver;
        this.sessions = sessions;
    }

    public void check(Context ctx, Set<Role> roles) {
        if (roles.contains(Role.PUBLIC)) return;

        String header = ctx.header("Authorization");
        if (header == null || !header.startsWith("Bearer "))
            throw new UnauthorizedException("Authentification requise");

        // 1. Signature, expiration et identifiant JWT.
        JwtService.Claims claims = jwt.verify(header.substring(7));
        AuthUser tokenUser = claims.user();

        // 2. Session persistée : présente, non révoquée, non expirée.
        sessions.validate(claims);

        // 3. Compte et rôle actuels.
        AuthUser currentUser = resolver.resolve(tokenUser.id());
        if (currentUser.role() != tokenUser.role())
            throw new UnauthorizedException("Rôle modifié, veuillez vous reconnecter");

        // 4. Autorisation de la route.
        if (!roles.contains(Role.TOUS) && !roles.contains(currentUser.role()))
            throw new ForbiddenException("Accès refusé");

        ctx.currentUser(currentUser);
        ctx.currentSessionJti(claims.jti());
    }
}
