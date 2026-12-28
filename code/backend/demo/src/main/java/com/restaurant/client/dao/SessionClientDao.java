package com.restaurant.client.dao;

import com.restaurant.client.model.SessionClient;
import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import java.time.LocalDateTime;
import java.util.Optional;

public class SessionClientDao extends GenericDao<SessionClient, Long> {
    public SessionClientDao(Database db) {
        super(db, "session_client", rs -> new SessionClient(
                rs.getLong("id"), rs.getLong("client_id"), rs.getString("jti"),
                rs.getObject("date_creation", LocalDateTime.class),
                rs.getObject("date_expiration", LocalDateTime.class),
                rs.getObject("date_revocation", LocalDateTime.class)));
    }

    public void creer(SessionClient session) {
        insert("""
                INSERT INTO session_client (client_id, jti, date_creation, date_expiration)
                VALUES (?, ?, ?, ?)
                """, session.clientId(), session.jti(), session.dateCreation(), session.dateExpiration());
    }

    public Optional<SessionClient> findByJti(String jti) {
        return queryOne("SELECT * FROM session_client WHERE jti = ?", jti);
    }

    public void revoquer(long clientId, String jti, LocalDateTime maintenant) {
        update("""
                UPDATE session_client SET date_revocation = ?
                WHERE client_id = ? AND jti = ? AND date_revocation IS NULL
                """, maintenant, clientId, jti);
    }

    public void purger(LocalDateTime avant) {
        update("""
                DELETE FROM session_client WHERE date_expiration < ? OR date_revocation < ?
                """, avant, avant);
    }
}
