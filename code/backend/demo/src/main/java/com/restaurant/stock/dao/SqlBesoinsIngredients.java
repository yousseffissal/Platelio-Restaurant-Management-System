package com.restaurant.stock.dao;

import com.restaurant.core.Database;
import com.restaurant.stock.service.BesoinsIngredients;
import java.math.BigDecimal;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.Map;
import java.util.TreeMap;

/** Lecture seule des tables commande et recette (tables du Dev 2 et du Dev 3). Remplaçable par une implémentation de leurs services. */
public class SqlBesoinsIngredients implements BesoinsIngredients {
    private final Database db;

    public SqlBesoinsIngredients(Database db) {
        this.db = db;
    }

    public Map<Long, BigDecimal> besoinsPourCommande(long commandeId) {
        return lire("SELECT lr.ingredient_id, SUM(lr.quantite_necessaire * lc.quantite) FROM ligne_commande lc "
                + "JOIN recette r ON r.produit_id = lc.produit_id JOIN ligne_recette lr ON lr.recette_id = r.id "
                + "WHERE lc.commande_id = ? GROUP BY lr.ingredient_id", commandeId);
    }

    public Map<Long, BigDecimal> besoinsPourProduit(long produitId) {
        return lire("SELECT lr.ingredient_id, lr.quantite_necessaire FROM recette r JOIN ligne_recette lr ON lr.recette_id = r.id WHERE r.produit_id = ?",
                produitId);
    }

    public Map<Long, BigDecimal> besoinsPourLigne(long ligneId) {
        return lire("SELECT ingredient_id, quantite FROM ligne_commande_ingredient WHERE ligne_commande_id = ? AND selectionne = TRUE ORDER BY ingredient_id",
                ligneId);
    }

    private Map<Long, BigDecimal> lire(String sql, long param) {
        return db.withConnection(c -> {
            try (PreparedStatement ps = c.prepareStatement(sql)) {
                ps.setLong(1, param);
                try (ResultSet rs = ps.executeQuery()) {
                    Map<Long, BigDecimal> besoins = new TreeMap<>();
                    while (rs.next()) besoins.put(rs.getLong(1), rs.getBigDecimal(2));
                    return besoins;
                }
            }
        });
    }
}
