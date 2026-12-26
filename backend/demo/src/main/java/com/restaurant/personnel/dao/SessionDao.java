package com.restaurant.personnel.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.personnel.model.SessionEmploye;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public class SessionDao extends GenericDao<SessionEmploye, Long> implements SessionRepository {
    public SessionDao(Database db) {
        super(db, "session_employe", rs -> new SessionEmploye(
                rs.getLong("id"),
                rs.getLong("employe_id"),
                rs.getString("jti"),
                rs.getObject("date_creation", LocalDateTime.class),
                rs.getObject("date_expiration", LocalDateTime.class),
                rs.getObject("date_revocation", LocalDateTime.class),
                rs.getString("user_agent")));
    }

    @Override
    public long creer(SessionEmploye s) {
        return insert("""
                INSERT INTO session_employe
                    (employe_id, jti, date_creation, date_expiration, user_agent)
                VALUES (?, ?, ?, ?, ?)
                """, s.employeId(), s.jti(), s.dateCreation(), s.dateExpiration(), s.userAgent());
    }

    @Override
    public Optional<SessionEmploye> findByJti(String jti) {
        return queryOne("SELECT * FROM session_employe WHERE jti = ?", jti);
    }

    @Override
    public List<SessionEmploye> listerActives(long employeId, LocalDateTime maintenant) {
        return query("""
                SELECT * FROM session_employe
                WHERE employe_id = ? AND date_revocation IS NULL
                    AND date_creation <= ? AND date_expiration > ?
                ORDER BY date_creation DESC, id DESC
                """, employeId, maintenant, maintenant);
    }

    @Override
    public boolean revoquer(long id, long employeId, LocalDateTime maintenant) {
        return update("""
                UPDATE session_employe SET date_revocation = ?
                WHERE id = ? AND employe_id = ?
                    AND date_revocation IS NULL AND date_expiration > ?
                """, maintenant, id, employeId, maintenant) > 0;
    }

    @Override
    public int revoquerToutes(long employeId, LocalDateTime maintenant) {
        return update("""
                UPDATE session_employe SET date_revocation = ?
                WHERE employe_id = ? AND date_revocation IS NULL AND date_expiration > ?
                """, maintenant, employeId, maintenant);
    }

    @Override
    public int purger(LocalDateTime avant) {
        return update("""
                DELETE FROM session_employe
                WHERE date_expiration < ? OR date_revocation < ?
                """, avant, avant);
    }
}
