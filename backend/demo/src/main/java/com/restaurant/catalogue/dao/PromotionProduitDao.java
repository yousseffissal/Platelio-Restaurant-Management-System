package com.restaurant.catalogue.dao;

import com.restaurant.core.Database;
import java.math.BigDecimal;

/** Une remise administrable par produit, sans écraser les promotions partagées existantes. */
public class PromotionProduitDao {
    private final Database db;
    public PromotionProduitDao(Database db) { this.db = db; }
    public static final String CODE_PREFIX = "PLATELIO-P-";

    // La plus forte remise active s'applique, les promotions ne se cumulent pas.
    public static final String ACTUELLE = """
            COALESCE((SELECT MAX(pr.pourcentage_remise)
              FROM produit_promotion pp JOIN promotion pr ON pr.id = pp.promotion_id
              WHERE pp.produit_id = p.id AND pr.active = TRUE
                AND pr.debut <= CURRENT_TIMESTAMP AND (pr.fin IS NULL OR pr.fin >= CURRENT_TIMESTAMP)), 0)
            """;
    public static final String CONFIGUREE = """
            COALESCE((SELECT MAX(pr.pourcentage_remise)
              FROM produit_promotion pp JOIN promotion pr ON pr.id = pp.promotion_id
              WHERE pp.produit_id = p.id AND pr.active = TRUE
                AND pr.code = CONCAT('PLATELIO-P-', p.id)), 0)
            """;

    public record Remises(BigDecimal actuelle, BigDecimal configuree) {}
    // Lecture verrouillante pour garantir le prix réel lors de la commande.
    public Remises verrouiller(long produitId) {
        return db.withConnection(c -> {
            BigDecimal actuelle = BigDecimal.ZERO, configuree = BigDecimal.ZERO;
            try (var ps = c.prepareStatement("""
                    SELECT pr.code, pr.pourcentage_remise, pr.active,
                      (pr.debut <= CURRENT_TIMESTAMP AND (pr.fin IS NULL OR pr.fin >= CURRENT_TIMESTAMP)) AS en_cours
                    FROM produit_promotion pp JOIN promotion pr ON pr.id = pp.promotion_id
                    WHERE pp.produit_id = ? FOR UPDATE
                    """)) {
                ps.setLong(1, produitId);
                try (var rs = ps.executeQuery()) {
                    while (rs.next()) {
                        if (!rs.getBoolean("active")) continue;
                        BigDecimal pct = rs.getBigDecimal("pourcentage_remise");
                        if (rs.getBoolean("en_cours")) actuelle = actuelle.max(pct);
                        if ((CODE_PREFIX + produitId).equals(rs.getString("code"))) configuree = pct;
                    }
                }
            }
            return new Remises(actuelle, configuree);
        });
    }

    public void modifier(long produitId, BigDecimal remise) {
        if (remise == null) return;
        db.withConnection(c -> {
            String code = CODE_PREFIX + produitId;
            if (remise.signum() == 0) {
                try (var ps = c.prepareStatement("UPDATE promotion SET active = FALSE WHERE code = ?")) {
                    ps.setString(1, code); ps.executeUpdate();
                }
                return null;
            }
            // Remise sans date d'expiration : reste active jusqu'à modification/désactivation.
            try (var ps = c.prepareStatement("""
                    INSERT INTO promotion(code, libelle, pourcentage_remise, debut, fin, active)
                    VALUES (?, ?, ?, CURRENT_TIMESTAMP, NULL, TRUE)
                    ON DUPLICATE KEY UPDATE pourcentage_remise = VALUES(pourcentage_remise),
                        debut = CURRENT_TIMESTAMP, fin = NULL, active = TRUE
                    """)) {
                ps.setString(1, code); ps.setString(2, "Remise produit #" + produitId);
                ps.setBigDecimal(3, remise); ps.executeUpdate();
            }
            try (var ps = c.prepareStatement("""
                    INSERT INTO produit_promotion(produit_id,promotion_id)
                    SELECT ?, id FROM promotion WHERE code = ?
                    AND NOT EXISTS (SELECT 1 FROM produit_promotion pp WHERE pp.produit_id = ? AND pp.promotion_id = promotion.id)
                    """)) {
                ps.setLong(1, produitId); ps.setString(2, code); ps.setLong(3, produitId); ps.executeUpdate();
            }
            return null;
        });
    }
}
