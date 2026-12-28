package com.restaurant.catalogue.dao;

import com.restaurant.catalogue.model.LigneRecette;
import com.restaurant.core.Database;
import com.restaurant.core.exception.ValidationException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.*;

/** Utilise les tables recette, ligne_recette et ingredient déjà prévues par le schéma. */
public class RecetteDao {
    private static final Set<String> UNITES = Set.of("KG", "G", "L", "ML", "UNITE", "PORTION");
    private final Database db;

    public RecetteDao(Database db) {
        this.db = db;
    }

    // Une seule lecture pour les produits de la page, pas de requête par carte.
    public Map<Long, List<LigneRecette>> lire(List<Long> ids) {
        if (ids.isEmpty()) return Map.of();
        String params = String.join(",", Collections.nCopies(ids.size(), "?"));
        return db.withConnection(c -> {
            Map<Long, List<LigneRecette>> result = new HashMap<>();
            try (var ps = c.prepareStatement("""
                    SELECT r.produit_id, i.id, i.designation, l.quantite_necessaire, l.unite, l.retirable
                    FROM recette r JOIN ligne_recette l ON l.recette_id = r.id
                    JOIN ingredient i ON i.id = l.ingredient_id WHERE r.produit_id IN (
                    """ + params + ") ORDER BY r.produit_id, l.id")) {
                for (int i = 0; i < ids.size(); i++) ps.setLong(i + 1, ids.get(i));
                try (var rs = ps.executeQuery()) {
                    while (rs.next()) result.computeIfAbsent(rs.getLong("produit_id"), k -> new ArrayList<>())
                            .add(new LigneRecette(rs.getLong("id"), rs.getString("designation"),
                                    rs.getBigDecimal("quantite_necessaire"), rs.getString("unite"), rs.getBoolean("retirable")));
                }
            }
            return result;
        });
    }

    // Appel dans la transaction du produit, sous son verrou.
    public void remplacer(long produitId, List<LigneRecette> lignes) {
        if (lignes == null) return;
        if (lignes.size() > 50) throw new ValidationException("50 ingrédients maximum par recette");
        var ingredients = new HashSet<Long>();
        var resolues = new ArrayList<LigneRecette>();
        for (var l : lignes) {
            if (l == null || l.designation() == null || l.designation().isBlank()
                    || l.designation().strip().length() > 120 || l.unite() == null || !UNITES.contains(l.unite())
                    || l.quantite() == null || l.quantite().signum() <= 0
                    || l.quantite().compareTo(new BigDecimal("1000000")) > 0
                    || l.quantite().stripTrailingZeros().scale() > 3)
                throw new ValidationException("Ingrédient, unité ou quantité invalide (3 décimales maximum)");
            long id = resoudre(l);
            if (!ingredients.add(id)) throw new ValidationException("Un ingrédient ne peut figurer qu'une fois dans la recette");
            resolues.add(new LigneRecette(id, l.designation().strip(), l.quantite(), l.unite(), l.retirable()));
        }
        // Une simple modification du prix ne recrée pas les lignes inchangées.
        var avant = lire(List.of(produitId)).getOrDefault(produitId, List.of());
        if (avant.size() == resolues.size() && java.util.stream.IntStream.range(0, avant.size()).allMatch(i -> {
            var a = avant.get(i);
            var b = resolues.get(i);
            return a.ingredientId().equals(b.ingredientId()) && a.unite().equals(b.unite())
                    && a.quantite().compareTo(b.quantite()) == 0 && a.retirable() == b.retirable();
        })) return;
        db.withConnection(c -> {
            Long recetteId = null;
            try (var ps = c.prepareStatement("SELECT id FROM recette WHERE produit_id = ? FOR UPDATE")) {
                ps.setLong(1, produitId);
                try (var rs = ps.executeQuery()) {
                    if (rs.next()) recetteId = rs.getLong(1);
                }
            }
            if (recetteId == null && resolues.isEmpty()) return null;
            if (recetteId == null) {
                try (var ps = c.prepareStatement("INSERT INTO recette(produit_id) VALUES (?)", java.sql.Statement.RETURN_GENERATED_KEYS)) {
                    ps.setLong(1, produitId);
                    ps.executeUpdate();
                    try (var rs = ps.getGeneratedKeys()) {
                        rs.next();
                        recetteId = rs.getLong(1);
                    }
                }
            }
            // Les instructions éventuelles de la recette et les ingrédients de stock sont conservés.
            try (var ps = c.prepareStatement("DELETE FROM ligne_recette WHERE recette_id = ?")) {
                ps.setLong(1, recetteId);
                ps.executeUpdate();
            }
            try (var ps = c.prepareStatement("INSERT INTO ligne_recette(recette_id, ingredient_id, quantite_necessaire, unite, retirable) VALUES (?,?,?,?,?)")) {
                for (var l : resolues) {
                    ps.setLong(1, recetteId);
                    ps.setLong(2, l.ingredientId());
                    ps.setBigDecimal(3, l.quantite());
                    ps.setString(4, l.unite());
                    ps.setBoolean(5, l.retirable());
                    ps.addBatch();
                }
                if (!resolues.isEmpty()) ps.executeBatch();
            }
            return null;
        });
    }

    private long resoudre(LigneRecette l) {
        return db.withConnection(c -> {
            String nom = l.designation().strip();
            if (l.ingredientId() != null) {
                try (var ps = c.prepareStatement("SELECT id, designation FROM ingredient WHERE id = ?")) {
                    ps.setLong(1, l.ingredientId());
                    try (var rs = ps.executeQuery()) {
                        if (rs.next() && rs.getString("designation").equals(nom)) return rs.getLong("id");
                    }
                }
                throw new ValidationException("Ingrédient introuvable ou modifié : " + nom);
            }
            try (var ps = c.prepareStatement("SELECT id FROM ingredient WHERE LOWER(designation) = LOWER(?) AND unite_mesure = ? ORDER BY id LIMIT 1")) {
                ps.setString(1, nom);
                ps.setString(2, l.unite());
                try (var rs = ps.executeQuery()) {
                    if (rs.next()) return rs.getLong(1);
                }
            }
            // Code déterministe : deux créations concurrentes du même ingrédient réutilisent sa ligne.
            String code = "REC-" + UUID.nameUUIDFromBytes((nom.toLowerCase(Locale.ROOT) + "|" + l.unite())
                    .getBytes(StandardCharsets.UTF_8)).toString().replace("-", "").substring(0, 24);
            try (var ps = c.prepareStatement("""
                    INSERT INTO ingredient(code, designation, unite_mesure) VALUES (?,?,?)
                    ON DUPLICATE KEY UPDATE code = code
                    """)) {
                ps.setString(1, code);
                ps.setString(2, nom);
                ps.setString(3, l.unite());
                ps.executeUpdate();
            }
            try (var ps = c.prepareStatement("SELECT id FROM ingredient WHERE code = ? FOR UPDATE")) {
                ps.setString(1, code);
                try (var rs = ps.executeQuery()) {
                    rs.next();
                    return rs.getLong(1);
                }
            }
        });
    }
}
