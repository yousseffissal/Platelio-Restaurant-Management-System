package com.restaurant.client.service;

import com.restaurant.client.dao.CompteClientDao;
import com.restaurant.client.dao.SessionClientDao;
import com.restaurant.client.dto.ClientInscriptionRequest;
import com.restaurant.client.dto.ClientLoginRequest;
import com.restaurant.client.dto.ClientProfilDto;
import com.restaurant.client.dto.ClientRequest;
import com.restaurant.client.model.CompteClient;
import com.restaurant.client.model.SessionClient;
import com.restaurant.core.AuthUser;
import com.restaurant.core.ClientAuthResolver;
import com.restaurant.core.Database;
import com.restaurant.core.JwtService;
import com.restaurant.core.PasswordHasher;
import com.restaurant.core.Role;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.UnauthorizedException;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.UUID;

/** Gère l’authentification et les sessions des comptes clients. */
public class ClientAuthService implements ClientAuthResolver {
    private final ClientService clients;
    private final CompteClientDao comptes;
    private final SessionClientDao sessions;
    private final JwtService jwt;
    private final Database db;

    // Une vérification BCrypt est aussi effectuée pour les emails inconnus.
    private final String hashFactice = PasswordHasher.hash(UUID.randomUUID().toString());

    public ClientAuthService(ClientService clients, CompteClientDao comptes,
            SessionClientDao sessions, JwtService jwt, Database db) {
        this.clients = clients;
        this.comptes = comptes;
        this.sessions = sessions;
        this.jwt = jwt;
        this.db = db;
    }

    public Map<String, Object> inscrire(ClientInscriptionRequest r) {
        ClientRequest fiche = r.fiche();
        String hash = PasswordHasher.hash(r.motDePasse());

        return db.inTransaction(() -> {
            if (comptes.findByEmail(fiche.email()).isPresent())
                throw new BusinessException("Email déjà utilisé");

            // Crée une nouvelle fiche ; ne relie jamais automatiquement un compte
            // à un client existant simplement en connaissant son email.
            var client = clients.creer(fiche);
            comptes.creer(client.id(), fiche.email(), hash);
            return Map.of("profil", ClientProfilDto.from(client,
                    new CompteClient(client.id(), fiche.email(), hash, true)));
        });
    }

    public Map<String, Object> login(ClientLoginRequest r) {
        r.validate();
        var compte = comptes.findByEmail(r.emailNormalise()).orElse(null);
        boolean valide = PasswordHasher.matches(r.motDePasse(),
                compte == null ? hashFactice : compte.motDePasseHash());

        if (!valide || compte == null || !compte.actif())
            throw new UnauthorizedException("Identifiants incorrects");

        return db.inTransaction(() -> {
            var courant = comptes.lockById(compte.id())
                    .filter(CompteClient::actif)
                    .filter(c -> c.emailConnexion().equals(compte.emailConnexion())
                            && c.motDePasseHash().equals(compte.motDePasseHash()))
                    .orElseThrow(() -> new UnauthorizedException("Identifiants incorrects"));

            var profil = ClientProfilDto.from(clients.getById(courant.id()), courant);
            var issued = jwt.generate(new AuthUser(courant.id(), Role.CLIENT));
            var claims = issued.claims();
            sessions.creer(new SessionClient(0, courant.id(), claims.jti(),
                    utc(claims.issuedAt()), utc(claims.expiresAt()), null));

            return Map.of("token", issued.token(), "profil", profil);
        });
    }

    @Override
    public AuthUser resolve(long id) {
        compteActif(id);
        return new AuthUser(id, Role.CLIENT);
    }

    @Override
    public void validate(JwtService.Claims claims) {
        if (claims.user().role() != Role.CLIENT)
            throw new UnauthorizedException("Session client invalide");
        LocalDateTime maintenant = maintenant();
        sessions.findByJti(claims.jti())
                .filter(s -> s.clientId() == claims.user().id())
                .filter(s -> s.activeA(maintenant))
                .filter(s -> s.dateCreation().equals(utc(claims.issuedAt()))
                        && s.dateExpiration().equals(utc(claims.expiresAt())))
                .orElseThrow(() -> new UnauthorizedException("Session expirée ou révoquée"));
    }

    public Map<String, Object> moi(long id) {
        var compte = compteActif(id);
        return Map.of("profil", ClientProfilDto.from(clients.getById(id), compte));
    }

    public void deconnecter(long id, String jti) {
        sessions.revoquer(id, jti, maintenant());
    }

    public void purger() {
        sessions.purger(maintenant().minusDays(30));
    }

    private CompteClient compteActif(long id) {
        return comptes.findById(id).filter(CompteClient::actif)
                .orElseThrow(() -> new UnauthorizedException("Compte inexistant ou inactif"));
    }

    private static LocalDateTime utc(long seconds) {
        return LocalDateTime.ofEpochSecond(seconds, 0, ZoneOffset.UTC);
    }

    private static LocalDateTime maintenant() {
        return LocalDateTime.now(ZoneOffset.UTC).withNano(0);
    }
}
