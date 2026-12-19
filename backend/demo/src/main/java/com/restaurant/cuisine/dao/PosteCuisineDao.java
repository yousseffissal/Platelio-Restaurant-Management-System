package com.restaurant.cuisine.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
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
        update(
                "UPDATE poste_cuisine SET nom = ?, categorie_associee = ? WHERE id = ?",
                r.nom().trim(),
                r.categorieAssociee().trim(),
                id
        );
    }

    public void ajusterCharge(long id, int delta) {
        update(
                "UPDATE poste_cuisine SET charge_actuelle = GREATEST(0, charge_actuelle + ?) WHERE id = ?",
                delta,
                id
        );
    }
}