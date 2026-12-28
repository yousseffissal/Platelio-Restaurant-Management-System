package com.restaurant.personnel.service;

import com.restaurant.core.AuthSessionValidator;
import com.restaurant.core.Database;
import com.restaurant.core.JwtService;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.core.exception.UnauthorizedException;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.personnel.dao.SessionRepository;
import com.restaurant.personnel.dto.SessionDto;
import com.restaurant.personnel.model.SessionEmploye;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

/** La présence d'une session active est obligatoire pour tout JWT authentifié. */
/** Gère les sessions du personnel et leur révocation. */
public class SessionService implements AuthSessionValidator {
    private final SessionRepository repo;
    private final Database db;
    private final JournalService journal;

    public SessionService(SessionRepository repo, Database db, JournalService journal) {
        this.repo = repo;
        this.db = db;
        this.journal = journal;
    }

    private static LocalDateTime utc(long seconds) {
        return LocalDateTime.ofEpochSecond(seconds, 0, ZoneOffset.UTC);
    }

    private static LocalDateTime maintenant() {
        return LocalDateTime.now(ZoneOffset.UTC).withNano(0);
    }

    private static String agent(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) return null;
        String s = userAgent.strip();
        int codePoints = s.codePointCount(0, s.length());
        return codePoints <= 255 ? s : s.substring(0, s.offsetByCodePoints(0, 255));
    }

    /** Appelée dans la transaction de login, après vérification du compte verrouillé. */
    public void creer(JwtService.Claims claims, String userAgent) {
        long employeId = claims.user().id();
        long id = repo.creer(new SessionEmploye(0, employeId, claims.jti(),
                utc(claims.issuedAt()), utc(claims.expiresAt()), null, agent(userAgent)));
        journal.enregistrer(employeId, "SESSION_CREE", "Session " + id);
    }

    @Override
    public void validate(JwtService.Claims claims) {
        LocalDateTime maintenant = maintenant();
        repo.findByJti(claims.jti())
                .filter(s -> s.employeId() == claims.user().id())
                .filter(s -> s.activeA(maintenant))
                .filter(s -> s.dateCreation().equals(utc(claims.issuedAt()))
                        && s.dateExpiration().equals(utc(claims.expiresAt())))
                .orElseThrow(() -> new UnauthorizedException("Session expirée ou révoquée"));
    }

    public record SessionAdmin(long id, long employeId, String nom, String role, String dateCreation, String dateExpiration,
            String dateRevocation, String userAgent, String statut, boolean courante) {}

    public List<SessionAdmin> toutes(String jti) {
        return db.withConnection(c -> {
            var result = new java.util.ArrayList<SessionAdmin>();
            var now = maintenant();
            try (var p = c.prepareStatement("SELECT s.*, e.nom,e.prenom,e.role FROM session_employe s JOIN employe e ON e.id=s.employe_id WHERE s.date_revocation IS NULL AND s.date_expiration > ? AND s.date_creation <= ? AND e.actif = TRUE ORDER BY s.date_creation DESC,s.id DESC")) {
                p.setObject(1, now);
                p.setObject(2, now);
                try (var rs = p.executeQuery()) {
                    while (rs.next()) {
                        var exp = rs.getObject("date_expiration", LocalDateTime.class);
                        result.add(new SessionAdmin(rs.getLong("id"), rs.getLong("employe_id"), rs.getString("prenom")+" "+rs.getString("nom"),
                                rs.getString("role"), rs.getObject("date_creation", LocalDateTime.class).toInstant(ZoneOffset.UTC)
                                .toString(), exp.toInstant(ZoneOffset.UTC).toString(), null, rs.getString("user_agent"),
                                "ACTIVE", java.util.Objects.equals(jti, rs.getString("jti"))));
                    }
                }
            }
            return result;
        });
    }

    public List<SessionDto> lister(long employeId, String currentJti) {
        if (employeId <= 0) throw new ValidationException("Identifiant employé invalide");
        return repo.listerActives(employeId, maintenant()).stream()
                .map(s -> SessionDto.from(s, currentJti)).toList();
    }

    /** Si une révocation concurrente a déjà fermé la session, la déconnexion reste réussie. */
    public void deconnecter(long employeId, String jti) {
        db.runInTransaction(() -> repo.findByJti(jti)
                .filter(s -> s.employeId() == employeId)
                .ifPresent(s -> {
                    if (repo.revoquer(s.id(), employeId, maintenant()))
                        journal.enregistrer(employeId, "SESSION_DECONNECTEE", "Session " + s.id());
        }));
    }

    public void revoquer(long id, long employeId, long auteur) {
        if (id <= 0 || employeId <= 0)
            throw new ValidationException("Identifiant invalide");
        db.runInTransaction(() -> {
            if (!repo.revoquer(id, employeId, maintenant()))
                throw new NotFoundException("Session active introuvable");
            journal.enregistrer(auteur, "SESSION_REVOQUEE",
                    "Session " + id + " - Employé " + employeId);
        });
    }

    /** Appelée dans la transaction et sous verrou de l'employé concerné. */
    public void revoquerToutes(long employeId) {
        repo.revoquerToutes(employeId, maintenant());
    }

    /** Conservation des sessions terminées pendant 30 jours au maximum. */
    public void purger() {
        repo.purger(maintenant().minusDays(30));
    }
}
