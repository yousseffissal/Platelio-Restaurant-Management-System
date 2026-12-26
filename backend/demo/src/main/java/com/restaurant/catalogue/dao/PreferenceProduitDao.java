package com.restaurant.catalogue.dao;

import com.restaurant.catalogue.dto.StatistiquesEvaluation;
import com.restaurant.core.Database;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class PreferenceProduitDao {
    private final Database db;

    public PreferenceProduitDao(Database db) {
        this.db = db;
    }

    // La clé primaire composite rend l'ajout idempotent.
    public void ajouterFavori(long clientId, long produitId) {
        execute("""
                INSERT INTO favori_client (client_id, produit_id) VALUES (?, ?)
                ON DUPLICATE KEY UPDATE produit_id = VALUES(produit_id)
                """, clientId, produitId);
    }

    public void retirerFavori(long clientId, long produitId) {
        execute("DELETE FROM favori_client WHERE client_id = ? AND produit_id = ?",
                clientId, produitId);
    }

    public Map<Long, Integer> notesClient(long clientId) {
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement(
                    "SELECT produit_id, note FROM evaluation_produit WHERE client_id = ?")) {
                ps.setLong(1, clientId);
                try (var rs = ps.executeQuery()) {
                    Map<Long, Integer> notes = new HashMap<>();
                    while (rs.next()) notes.put(rs.getLong("produit_id"), rs.getInt("note"));
                    return notes;
                }
            }
        });
    }

    // Une nouvelle note remplace l'ancienne, au lieu d'ajouter un second vote.
    public void noter(long clientId, long produitId, int note) {
        execute("""
                INSERT INTO evaluation_produit (client_id, produit_id, note) VALUES (?, ?, ?)
                ON DUPLICATE KEY UPDATE note = VALUES(note)
                """, clientId, produitId, note);
    }

    public void retirerNote(long clientId, long produitId) {
        execute("DELETE FROM evaluation_produit WHERE client_id = ? AND produit_id = ?",
                clientId, produitId);
    }

    // Une seule requête agrégée pour tous les produits d'une page (pas de N+1).
    public Map<Long, StatistiquesEvaluation> statistiques(List<Long> produits) {
        if (produits.isEmpty()) return Map.of();
        String placeholders = String.join(",", Collections.nCopies(produits.size(), "?"));
        String sql = """
                SELECT produit_id, ROUND(AVG(note), 2) AS moyenne, COUNT(*) AS nombre
                FROM evaluation_produit
                WHERE produit_id IN (%s)
                GROUP BY produit_id
                """.formatted(placeholders);
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement(sql)) {
                for (int i = 0; i < produits.size(); i++) ps.setLong(i + 1, produits.get(i));
                try (var rs = ps.executeQuery()) {
                    Map<Long, StatistiquesEvaluation> result = new HashMap<>();
                    while (rs.next()) result.put(rs.getLong("produit_id"),
                            new StatistiquesEvaluation(rs.getBigDecimal("moyenne"), rs.getLong("nombre")));
                    return result;
                }
            }
        });
    }

    public StatistiquesEvaluation statistiques(long produitId) {
        return statistiques(List.of(produitId)).getOrDefault(produitId, StatistiquesEvaluation.VIDE);
    }

    private void execute(String sql, Object... params) {
        db.withConnection(c -> {
            try (var ps = c.prepareStatement(sql)) {
                for (int i = 0; i < params.length; i++) ps.setObject(i + 1, params[i]);
                ps.executeUpdate();
                return null;
            }
        });
    }
}
