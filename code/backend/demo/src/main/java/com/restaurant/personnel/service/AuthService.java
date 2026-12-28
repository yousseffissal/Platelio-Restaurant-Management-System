package com.restaurant.personnel.service;

import com.restaurant.core.AuthUser;
import com.restaurant.core.AuthUserResolver;
import com.restaurant.core.Database;
import com.restaurant.core.JwtService;
import com.restaurant.core.exception.UnauthorizedException;
import com.restaurant.personnel.dao.EmployeRepository;
import com.restaurant.personnel.dto.EmployeDto;
import com.restaurant.personnel.dto.LoginRequest;
import com.restaurant.personnel.model.Employe;
import java.util.Map;

/** Gère l’authentification du personnel et ses sessions. */
public class AuthService implements AuthUserResolver {
    private final EmployeRepository repo;
    private final JwtService jwt;
    private final Database db;
    private final SessionService sessions;

    public AuthService(EmployeRepository repo, JwtService jwt, Database db, SessionService sessions) {
        this.repo = repo;
        this.jwt = jwt;
        this.db = db;
        this.sessions = sessions;
    }

    @Override
    public AuthUser resolve(long id) {
        Employe e = repo.findById(id).filter(Employe::actif)
                .orElseThrow(() -> new UnauthorizedException("Compte inexistant ou inactif"));
        return new AuthUser(e.id(), e.role().toRole());
    }

    public Map<String, Object> login(LoginRequest r, String userAgent) {
        return db.inTransaction(() -> {
            // Le verrou est partagé avec les modifications du compte et les désactivations.
            long id = repo.findByIdentifiant(r.identifiant())
                    .map(Employe::id)
                    .orElseThrow(() -> new UnauthorizedException("Identifiants incorrects"));

            Employe e = repo.lockById(id)
                    .filter(x -> r.identifiant().equalsIgnoreCase(x.matricule())
                            || r.identifiant().equalsIgnoreCase(x.email()))
                    .filter(x -> x.authentifier(r.motDePasse()))
                    .orElseThrow(() -> new UnauthorizedException("Identifiants incorrects"));

            JwtService.IssuedToken issued = jwt.generate(new AuthUser(e.id(), e.role().toRole()));
            sessions.creer(issued.claims(), userAgent);

            return Map.of("token", issued.token(), "profil", EmployeDto.from(e),
                    "permissions", e.role().permissions());
        });
    }

    public Map<String, Object> moi(long id) {
        Employe e = repo.findById(id).filter(Employe::actif)
                .orElseThrow(() -> new UnauthorizedException("Compte inactif"));
        return Map.of("profil", EmployeDto.from(e), "permissions", e.role().permissions());
    }
}
