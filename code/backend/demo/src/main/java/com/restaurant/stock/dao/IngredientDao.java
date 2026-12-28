package com.restaurant.stock.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.stock.dto.IngredientRequest;
import com.restaurant.stock.model.Ingredient;
import com.restaurant.stock.model.UniteMesure;
import java.util.List;
import java.time.LocalDate;
import java.util.Optional;

public class IngredientDao extends GenericDao<Ingredient, Long> implements IngredientRepository {
    private static final String BASE = "SELECT i.id, i.code, i.designation, i.unite_mesure, i.seuil_minimal, i.conditions_conservation, "
            + "COALESCE(l.quantite_disponible, 0) AS quantite_disponible FROM ingredient i "
            + "LEFT JOIN (SELECT ingredient_id, SUM(quantite_restante) AS quantite_disponible FROM lot_ingredient "
            + "WHERE date_peremption IS NULL OR date_peremption >= ? GROUP BY ingredient_id) l ON l.ingredient_id = i.id";

    public IngredientDao(Database db) {
        super(db, "ingredient", rs -> new Ingredient(rs.getLong("id"), rs.getString("code"), rs.getString("designation"),
                UniteMesure.valueOf(rs.getString("unite_mesure")), rs.getBigDecimal("quantite_disponible"),
                rs.getBigDecimal("seuil_minimal"), rs.getString("conditions_conservation")));
    }

    @Override public Optional<Ingredient> findById(Long id) {
        return queryOne(BASE + " WHERE i.id = ?", LocalDate.now(), id);
    }

    @Override public List<Ingredient> findAll() {
        return query(BASE + " ORDER BY i.designation", LocalDate.now());
    }

    public List<Ingredient> sousSeuil() {
        return query(BASE + " WHERE COALESCE(l.quantite_disponible, 0) < i.seuil_minimal ORDER BY i.designation",
                LocalDate.now());
    }

    public long creer(IngredientRequest r) {
        return insert("INSERT INTO ingredient (code, designation, unite_mesure, seuil_minimal, conditions_conservation) VALUES (?,?,?,?,?)",
                r.code().trim(), r.designation().trim(), r.unite().name(), r.seuilOuZero(), r.conditionsConservation());
    }

    public void modifier(long id, IngredientRequest r) {
        update("UPDATE ingredient SET code=?, designation=?, unite_mesure=?, seuil_minimal=?, conditions_conservation=? WHERE id=?",
                r.code().trim(), r.designation().trim(), r.unite().name(), r.seuilOuZero(), r.conditionsConservation(),
                id);
    }
}
