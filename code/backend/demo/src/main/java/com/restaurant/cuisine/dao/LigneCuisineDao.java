package com.restaurant.cuisine.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.cuisine.model.EtatPreparation;
import com.restaurant.cuisine.model.LigneCuisine;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/** Lit et met à jour ligne_commande pour la cuisine (colonnes : statut_preparation, debut/fin_preparation, poste_id). */
public class LigneCuisineDao extends GenericDao<LigneCuisine, Long> implements LigneCuisineRepository {
    private static final String BASE = "SELECT lc.id, lc.commande_id, c.numero_unique AS commande_numero, c.date_creation AS date_commande, c.mode_consommation, "
            + "t.numero AS table_numero, lc.produit_id, p.nom AS produit_nom, p.categorie, p.temps_preparation_estime_min AS temps_preparation_min, lc.quantite, lc.instructions_particulieres AS instructions, "
            + "lc.statut_preparation, lc.debut_preparation, lc.fin_preparation, lc.poste_cuisine_id AS poste_id, pc.nom AS poste_nom "
            + "FROM ligne_commande lc JOIN commande c ON c.id = lc.commande_id JOIN produit p ON p.id = lc.produit_id "
            + "LEFT JOIN table_restaurant t ON t.id = c.table_id LEFT JOIN poste_cuisine pc ON pc.id = lc.poste_cuisine_id";

    public LigneCuisineDao(Database db) {
        super(db, "ligne_commande", rs -> new LigneCuisine(rs.getLong("id"), rs.getLong("commande_id"), rs.getString("commande_numero"),
                rs.getLong("produit_id"), rs.getString("produit_nom"), rs.getString("categorie"), rs.getInt("quantite"),
                rs.getString("instructions"), EtatPreparation.valueOf(rs.getString("statut_preparation")),
                rs.getObject("debut_preparation", LocalDateTime.class), rs.getObject("fin_preparation", LocalDateTime.class),
                rs.getObject("poste_id", Long.class), rs.getString("poste_nom"), rs.getObject("date_commande",
                LocalDateTime.class),
                rs.getInt("temps_preparation_min"), rs.getString("mode_consommation"), rs.getObject("table_numero",
                Integer.class)));
    }

    @Override public Optional<LigneCuisine> findById(Long id) {
        return queryOne(BASE + " WHERE lc.id = ?", id);
    }

    public Optional<LigneCuisine> lockById(long id) {
        return queryOne(BASE + " WHERE lc.id = ? FOR UPDATE", id);
    }

    public void lockCommande(long commandeId) {
        db.withConnection(c -> {
            try (PreparedStatement ps = c.prepareStatement("SELECT id FROM commande WHERE id = ? AND statut IN ('CONFIRMEE','EN_PREPARATION') FOR UPDATE")) {
                ps.setLong(1, commandeId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) throw new com.restaurant.core.exception.BusinessException("Commande non active en cuisine");
                    return true;
                }
            }
        });
    }

    public List<LigneCuisine> file(String poste) {
        return query(BASE + " WHERE c.statut IN ('CONFIRMEE', 'EN_PREPARATION') AND (? IS NULL OR pc.nom = ?) ORDER BY c.date_creation DESC, lc.id DESC",
                poste, poste);
    }

    public List<LigneCuisine> parCommande(long commandeId) {
        return query(BASE + " WHERE lc.commande_id = ? ORDER BY lc.id FOR UPDATE", commandeId);
    }

    public Optional<Long> choisirPoste(String categorie) {
        return Optional.ofNullable(db.withConnection(c -> {
            try (PreparedStatement ps = c.prepareStatement("SELECT id FROM poste_cuisine WHERE categorie_associee = ? ORDER BY charge_actuelle, id LIMIT 1 FOR UPDATE")) {
                ps.setString(1, categorie);
                try (ResultSet rs = ps.executeQuery()) {
                    return rs.next() ? rs.getLong(1) : null;
                }
            }
        }));
    }

    public void affecter(long ligneId, long posteId) {
        update("UPDATE ligne_commande SET poste_cuisine_id = ? WHERE id = ?", posteId, ligneId);
    }

    public void ajusterCharge(long posteId, int delta) {
        update("UPDATE poste_cuisine SET charge_actuelle = GREATEST(charge_actuelle + ?, 0) WHERE id = ?",
                delta, posteId);
    }

    public void demarrer(long ligneId, LocalDateTime debut) {
        update("UPDATE ligne_commande SET statut_preparation = 'EN_PREPARATION', debut_preparation = ? WHERE id = ?",
                debut, ligneId);
    }

    public void terminer(long ligneId, LocalDateTime fin) {
        update("UPDATE ligne_commande SET statut_preparation = 'PRETE', fin_preparation = ? WHERE id = ?",
                fin, ligneId);
    }
}
