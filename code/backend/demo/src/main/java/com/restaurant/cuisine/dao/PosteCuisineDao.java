package com.restaurant.cuisine.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.cuisine.dto.PosteCuisineRequest;
import com.restaurant.cuisine.model.PosteCuisine;
import java.util.List;

public class PosteCuisineDao extends GenericDao<PosteCuisine, Long> {

    public PosteCuisineDao(Database db) {
        super(db, "poste_cuisine", rs -> new PosteCuisine(
                rs.getLong("id"),
                rs.getString("nom"),
                rs.getString("categorie_associee"),
                rs.getInt("charge_actuelle")
        ));
    }

    public List<PosteCuisine> lister() {
        return query("SELECT * FROM poste_cuisine ORDER BY nom, id");
    }

    public long creer(PosteCuisineRequest r) {
        return insert(
                "INSERT INTO poste_cuisine (nom, categorie_associee, charge_actuelle) VALUES (?, ?, 0)",
                r.nom().trim(),
                r.categorieAssociee().trim()
        );
    }

    public void modifier(long id, PosteCuisineRequest r) {
        db.runInTransaction(() -> {
            // Même verrou que l'affectation effectuée lors de la confirmation.
            PosteCuisine actuel = queryOne("SELECT * FROM poste_cuisine WHERE id = ? FOR UPDATE", id)
                    .orElseThrow(() -> new NotFoundException("Poste de cuisine introuvable"));
            String categorie = r.categorieAssociee().trim();
            if (!actuel.categorieAssociee().equals(categorie) && existe("""
                    SELECT 1 FROM ligne_commande lc
                    JOIN commande c ON c.id = lc.commande_id
                    WHERE lc.poste_cuisine_id = ?
                      AND c.statut IN ('CONFIRMEE','EN_PREPARATION')
                      AND lc.statut_preparation IN ('EN_ATTENTE','EN_PREPARATION')
                    LIMIT 1
                    """, id)) {
                throw new BusinessException("Terminez les préparations actives avant de changer la catégorie du poste");
            }
            update("UPDATE poste_cuisine SET nom = ?, categorie_associee = ? WHERE id = ?",
                    r.nom().trim(), categorie, id);
        });
    }

    @Override
    public boolean deleteById(Long id) {
        return db.inTransaction(() -> {
            if (queryOne("SELECT * FROM poste_cuisine WHERE id = ? FOR UPDATE", id).isEmpty()) {
                return false;
            }
            // Conserver les affectations historiques et ne pas supprimer un poste utilisé.
            if (existe("SELECT 1 FROM ligne_commande WHERE poste_cuisine_id = ? LIMIT 1", id)) {
                throw new BusinessException("Ce poste est lié à des commandes et ne peut pas être supprimé");
            }
            return super.deleteById(id);
        });
    }

    private boolean existe(String sql, long posteId) {
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement(sql)) {
                ps.setLong(1, posteId);
                try (var rs = ps.executeQuery()) {
                    return rs.next();
                }
            }
        });
    }

    public void ajusterCharge(long id, int delta) {
        update(
                "UPDATE poste_cuisine SET charge_actuelle = GREATEST(0, charge_actuelle + ?) WHERE id = ?",
                delta,
                id
        );
    }
}
