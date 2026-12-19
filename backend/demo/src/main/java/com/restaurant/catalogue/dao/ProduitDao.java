package com.restaurant.catalogue.dao;

import com.restaurant.catalogue.model.CategorieProduit;
import com.restaurant.catalogue.model.Produit;
import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.core.PageResult;
import java.util.Optional;

public class ProduitDao extends GenericDao<Produit, Long> implements ProduitRepository {

    private static final String FILTRES = """
            WHERE (? IS NULL OR categorie = ?)
              AND (? IS NULL OR disponible_manuellement = ?)
              AND (? IS NULL OR nom LIKE ? ESCAPE '!' OR description LIKE ? ESCAPE '!')
            """;

    public ProduitDao(Database db) {
        super(db, "produit", rs -> new Produit(
                rs.getLong("id"), rs.getString("nom"), rs.getString("description"),
                rs.getBigDecimal("prix_unitaire"),
                CategorieProduit.valueOf(rs.getString("categorie")),
                rs.getBoolean("disponible_manuellement"),
                rs.getInt("temps_preparation_estime_min"),
                rs.getString("image_url")));
    }

    @Override
    public Optional<Produit> lockById(long id) {
        return queryOne("SELECT * FROM produit WHERE id = ? FOR UPDATE", id);
    }

    @Override
    public PageResult<Produit> rechercher(String q, CategorieProduit categorie,
                                         Boolean disponible, int page, int taille) {
        String cat = categorie == null ? null : categorie.name();
        String like = q == null ? null : "%" + q.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
        long offset = ((long) page - 1) * taille;

        return db.inTransaction(() -> {
            long total = compter(cat, disponible, like);
            var produits = query("SELECT * FROM produit " + FILTRES + """
                    ORDER BY nom, id
                    LIMIT ? OFFSET ?
                    """, cat, cat, disponible, disponible, like, like, like,
                    taille, offset);
            return new PageResult<>(produits, page, taille, total);
        });
    }

    private long compter(String cat, Boolean disponible, String like) {
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement("SELECT COUNT(*) FROM produit " + FILTRES)) {
                Object[] params = {cat, cat, disponible, disponible, like, like, like};
                for (int i = 0; i < params.length; i++) ps.setObject(i + 1, params[i]);
                try (var rs = ps.executeQuery()) {
                    rs.next();
                    return rs.getLong(1);
                }
            }
        });
    }

    @Override
    public long creer(Produit p) {
        return insert("""
                INSERT INTO produit
                    (nom, description, prix_unitaire, categorie, disponible_manuellement,
                     temps_preparation_estime_min, image_url)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, p.nom(), p.description(), p.prixUnitaire(), p.categorie().name(),
                p.disponibleManuellement(), p.tempsPreparationEstimeMin(), p.imageUrl());
    }

    @Override
    public void modifier(Produit p) {
        update("""
                UPDATE produit SET nom = ?, description = ?, prix_unitaire = ?, categorie = ?,
                    disponible_manuellement = ?, temps_preparation_estime_min = ?, image_url = ?
                WHERE id = ?
                """, p.nom(), p.description(), p.prixUnitaire(), p.categorie().name(),
                p.disponibleManuellement(), p.tempsPreparationEstimeMin(), p.imageUrl(), p.id());
    }

    @Override
    public void changerDisponibilite(long id, boolean disponible) {
        update("UPDATE produit SET disponible_manuellement = ? WHERE id = ?", disponible, id);
    }
}
