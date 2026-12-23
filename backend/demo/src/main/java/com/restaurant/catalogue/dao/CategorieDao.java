package com.restaurant.catalogue.dao;

import com.restaurant.catalogue.model.CategorieCatalogue;
import com.restaurant.catalogue.model.CategorieProduit;
import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import java.util.List;
import java.util.Optional;

public class CategorieDao extends GenericDao<CategorieCatalogue, Long> implements CategorieRepository {
    public CategorieDao(Database db) {
        super(db, "categorie_produit", rs -> new CategorieCatalogue(
                rs.getLong("id"), rs.getString("nom"),
                CategorieProduit.valueOf(rs.getString("type")),
                rs.getBoolean("actif"), rs.getString("code_base") != null));
    }

    @Override public Optional<CategorieCatalogue> lockById(long id) {
        return queryOne("SELECT * FROM categorie_produit WHERE id = ? FOR UPDATE", id);
    }

    @Override public Optional<CategorieCatalogue> findParDefaut(CategorieProduit type) {
        return queryOne("SELECT * FROM categorie_produit WHERE code_base = ?", type.name());
    }

    @Override public Optional<CategorieCatalogue> findByNom(String nom) {
        return queryOne("SELECT * FROM categorie_produit WHERE nom = ?", nom);
    }

    @Override public List<CategorieCatalogue> lister(boolean uniquementActives) {
        return query("""
                SELECT * FROM categorie_produit WHERE (? = FALSE OR actif = TRUE)
                ORDER BY `type`, nom, id
                """, uniquementActives);
    }

    @Override public long creer(String nom, CategorieProduit type) {
        return insert("INSERT INTO categorie_produit (nom, `type`) VALUES (?, ?)", nom, type.name());
    }

    @Override public void renommer(long id, String nom) {
        update("UPDATE categorie_produit SET nom = ? WHERE id = ?", nom, id);
    }

    @Override public void changerActivation(long id, boolean actif) {
        update("UPDATE categorie_produit SET actif = ? WHERE id = ?", actif, id);
    }
}
