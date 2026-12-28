package com.restaurant.catalogue.dao;

import com.restaurant.catalogue.model.OffrePromotion;
import com.restaurant.core.Database;
import java.math.BigDecimal;
import java.util.*;

/** Une remise administrable par produit, sans écraser les promotions partagées existantes. */
public class PromotionProduitDao {
    private final Database db;

    public PromotionProduitDao(Database db) {
        this.db = db;
    }

    public static final String CODE_PREFIX = "PLATELIO-P-";

    // Le filtre catalogue inclut aussi les offres conditionnées à une quantité.
    public static final String ACTUELLE = """
            COALESCE((SELECT MAX(pr.pourcentage_remise)
              FROM produit_promotion pp JOIN promotion pr ON pr.id = pp.promotion_id
              WHERE pp.produit_id = p.id AND pr.active = TRUE
                AND pr.debut <= CURRENT_TIMESTAMP AND (pr.fin IS NULL OR pr.fin >= CURRENT_TIMESTAMP)), 0)
            """;

    public record Remises(BigDecimal configuree, int quantiteConfiguree, List<OffrePromotion> offres) {
        public static final Remises VIDE = new Remises(BigDecimal.ZERO, 1, List.of());
    }

    // Une lecture pour toute la page, ou une lecture verrouillée lors d'une commande.
    public Map<Long, Remises> lire(List<Long> ids, boolean verrouiller) {
        if (ids.isEmpty()) return Map.of();
        String params = String.join(",", Collections.nCopies(ids.size(), "?"));
        return db.withConnection(c -> {
            Map<Long, List<OffrePromotion>> offres = new HashMap<>();
            Map<Long, OffrePromotion> configurees = new HashMap<>();
            try (var ps = c.prepareStatement("""
                    SELECT pp.produit_id, pr.code, pr.pourcentage_remise, pr.quantite_min, pr.active,
                      (pr.debut <= CURRENT_TIMESTAMP AND (pr.fin IS NULL OR pr.fin >= CURRENT_TIMESTAMP)) AS en_cours
                    FROM produit_promotion pp JOIN promotion pr ON pr.id = pp.promotion_id
                    WHERE pp.produit_id IN (
                    """ + params + ") ORDER BY pp.produit_id, pr.id" + (verrouiller ? " FOR UPDATE" : ""))) {
                for (int i = 0; i < ids.size(); i++) ps.setLong(i + 1, ids.get(i));
                try (var rs = ps.executeQuery()) {
                    while (rs.next()) {
                        if (!rs.getBoolean("active")) continue;
                        long id = rs.getLong("produit_id");
                        var offre = new OffrePromotion(rs.getBigDecimal("pourcentage_remise"),
                                rs.getInt("quantite_min"), null);
                        if (rs.getBoolean("en_cours"))
                            offres.computeIfAbsent(id, k -> new ArrayList<>()).add(offre);
                        if ((CODE_PREFIX + id).equals(rs.getString("code"))) configurees.put(id, offre);
                    }
                }
            }
            Map<Long, Remises> result = new HashMap<>();
            for (long id : ids) {
                var configuree = configurees.get(id);
                result.put(id, new Remises(configuree == null ? BigDecimal.ZERO : configuree.pourcentage(),
                        configuree == null ? 1 : configuree.quantiteMin(), offres.getOrDefault(id, List.of())));
            }
            return result;
        });
    }

    public Remises verrouiller(long produitId) {
        return lire(List.of(produitId), true).getOrDefault(produitId, Remises.VIDE);
    }

    public void modifier(long produitId, BigDecimal remise, int quantiteMin) {
        if (remise == null) return;
        db.withConnection(c -> {
            String code = CODE_PREFIX + produitId;
            if (remise.signum() == 0) {
                try (var ps = c.prepareStatement("UPDATE promotion SET active = FALSE WHERE code = ?")) {
                    ps.setString(1, code);
                    ps.executeUpdate();
                }
                return null;
            }
            // Remise sans date d'expiration : reste active jusqu'à modification/désactivation.
            try (var ps = c.prepareStatement("""
                    INSERT INTO promotion(code, libelle, pourcentage_remise, quantite_min, debut, fin, active)
                    VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, NULL, TRUE)
                    ON DUPLICATE KEY UPDATE pourcentage_remise = VALUES(pourcentage_remise),
                        quantite_min = VALUES(quantite_min), debut = CURRENT_TIMESTAMP, fin = NULL, active = TRUE
                    """)) {
                ps.setString(1, code);
                ps.setString(2, "Remise produit #" + produitId);
                ps.setBigDecimal(3, remise);
                ps.setInt(4, quantiteMin);
                ps.executeUpdate();
            }
            try (var ps = c.prepareStatement("""
                    INSERT INTO produit_promotion(produit_id,promotion_id)
                    SELECT ?, id FROM promotion WHERE code = ?
                    AND NOT EXISTS (SELECT 1 FROM produit_promotion pp WHERE pp.produit_id = ? AND pp.promotion_id = promotion.id)
                    """)) {
                ps.setLong(1, produitId);
                ps.setString(2, code);
                ps.setLong(3, produitId);
                ps.executeUpdate();
            }
            return null;
        });
    }
}
