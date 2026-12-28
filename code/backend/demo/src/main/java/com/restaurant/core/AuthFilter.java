package com.restaurant.core;

import com.restaurant.core.exception.ForbiddenException;
import com.restaurant.core.exception.UnauthorizedException;
import java.util.Set;
import java.util.function.Supplier;

/** Vérifie les jetons, les sessions et les rôles avant l’exécution d’une route. */
public class AuthFilter {
    private final JwtService jwt;
    private final AuthUserResolver resolver;
    private final AuthSessionValidator sessions;
    private final Supplier<ClientAuthResolver> clientAuth;

    public AuthFilter(JwtService jwt, AuthUserResolver resolver, AuthSessionValidator sessions) {
        this(jwt, resolver, sessions, () -> {
            throw new UnauthorizedException("Authentification client indisponible");
        });
    }

    public AuthFilter(JwtService jwt, AuthUserResolver resolver, AuthSessionValidator sessions,
            Supplier<ClientAuthResolver> clientAuth) {
        this.jwt = jwt;
        this.resolver = resolver;
        this.sessions = sessions;
        this.clientAuth = clientAuth;
    }

    public void check(Context ctx, Set<Role> roles) {
        if (roles.contains(Role.PUBLIC)) return;

        String header = ctx.header("Authorization");
        if (header == null || !header.startsWith("Bearer "))
            throw new UnauthorizedException("Authentification requise");

        // 1. Signature, expiration, domaine d'identité et identifiant JWT.
        JwtService.Claims claims = jwt.verify(header.substring(7));
        AuthUser tokenUser = claims.user();

        // 2. Validation dans le bon domaine, même si les identifiants se recoupent.
        AuthUser currentUser;
        if (tokenUser.role() == Role.CLIENT) {
            ClientAuthResolver auth = clientAuth.get();
            auth.validate(claims);
            currentUser = auth.resolve(tokenUser.id());
        } else {
            sessions.validate(claims);
            currentUser = resolver.resolve(tokenUser.id());
        }

        // 3. Le compte et le rôle doivent toujours correspondre au jeton.
        if (currentUser.id() != tokenUser.id() || currentUser.role() != tokenUser.role())
            throw new UnauthorizedException("Compte ou rôle modifié, veuillez vous reconnecter");

        // 4. TOUS reste réservé aux employés ; CLIENT doit être explicitement autorisé.
        boolean autorise = roles.contains(currentUser.role())
                || (currentUser.role() != Role.CLIENT && roles.contains(Role.TOUS));
        if (!autorise) throw new ForbiddenException("Accès refusé");

        ctx.currentUser(currentUser);
        ctx.currentSessionJti(claims.jti());
    }
}
