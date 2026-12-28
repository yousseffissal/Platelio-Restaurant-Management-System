package com.restaurant.commande.dao;

import com.restaurant.commande.model.HistoriqueCommande;
import com.restaurant.commande.model.StatutCommande;
import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import java.time.LocalDateTime;
import java.util.List;

public class HistoriqueCommandeDao extends GenericDao<HistoriqueCommande, Long> {

    public HistoriqueCommandeDao(Database db) {
        super(db, "historique_commande", rs -> {
            String ancien = rs.getString("ancien_statut");
            return new HistoriqueCommande(
                    rs.getLong("id"),
                    rs.getLong("commande_id"),
                    rs.getObject("employe_id", Long.class),
                    rs.getObject("date_heure", LocalDateTime.class),
                    ancien == null ? null : StatutCommande.valueOf(ancien),
                    StatutCommande.valueOf(rs.getString("nouveau_statut")),
                    rs.getString("description_changement")
            );
        });
    }

    public List<HistoriqueCommande> findByCommandeId(long commandeId) {
        return query(
                "SELECT * FROM historique_commande WHERE commande_id = ? ORDER BY date_heure DESC, id DESC",
                commandeId
        );
    }

    public void creer(long commandeId, Long employeId, StatutCommande ancienStatut, StatutCommande nouveauStatut,
            String description) {
        insert(
                """
                INSERT INTO historique_commande (
                    commande_id,
                    employe_id,
                    date_heure,
                    ancien_statut,
                    nouveau_statut,
                    description_changement
                )
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                commandeId,
                employeId,
                LocalDateTime.now(),
                ancienStatut == null ? null : ancienStatut.name(),
                nouveauStatut.name(),
                description
        );
    }
}
