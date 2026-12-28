package com.restaurant.cuisine.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.cuisine.dto.IncidentCuisineRequest;
import com.restaurant.cuisine.model.IncidentCuisine;
import com.restaurant.cuisine.model.TypeIncident;
import java.time.LocalDateTime;
import java.util.List;

public class IncidentCuisineDao extends GenericDao<IncidentCuisine, Long> {
    private static final String FILTRE = " WHERE (? IS NULL OR resolu = ?)";

    public IncidentCuisineDao(Database db) {
        super(db, "incident_cuisine", rs -> new IncidentCuisine(
                rs.getLong("id"),
                rs.getLong("commande_id"),
                rs.getLong("employe_id"),
                rs.getObject("date_signalement", LocalDateTime.class),
                TypeIncident.valueOf(rs.getString("type")),
                rs.getString("description"),
                rs.getBoolean("resolu")
        ));
    }

    public List<IncidentCuisine> lister(Boolean resolu, int limite, int decalage) {
        return query(
                "SELECT * FROM incident_cuisine" + FILTRE + " ORDER BY date_signalement DESC, id DESC LIMIT ? OFFSET ?",
                resolu, resolu, limite, decalage
        );
    }

    public long compter(Boolean resolu) {
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement("SELECT COUNT(*) FROM incident_cuisine" + FILTRE)) {
                ps.setObject(1, resolu);
                ps.setObject(2, resolu);
                try (var rs = ps.executeQuery()) {
                    rs.next();
                    return rs.getLong(1);
                }
            }
        });
    }

    public List<IncidentCuisine> findByCommandeId(long commandeId) {
        return query(
                "SELECT * FROM incident_cuisine WHERE commande_id = ? ORDER BY date_signalement DESC",
                commandeId
        );
    }

    public long creer(IncidentCuisineRequest r, long employeId) {
        return insert(
                """
                INSERT INTO incident_cuisine (
                    commande_id,
                    employe_id,
                    date_signalement,
                    type,
                    description,
                    resolu
                )
                VALUES (?, ?, ?, ?, ?, FALSE)
                """,
                r.commandeId(),
                employeId,
                LocalDateTime.now(),
                r.type().name(),
                r.description()
        );
    }

    public void marquerResolu(long id, boolean resolu) {
        update("UPDATE incident_cuisine SET resolu = ? WHERE id = ?", resolu, id);
    }
}
