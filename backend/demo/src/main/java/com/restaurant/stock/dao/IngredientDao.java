
package com.restaurant.stock.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.stock.dto.IngredientRequest;
import com.restaurant.stock.model.Ingredient;
import com.restaurant.stock.model.UniteMesure;

import java.util.List;
import java.util.Optional;

public class IngredientDao extends GenericDao<Ingredient, Long>
        implements IngredientRepository {

    private static final String BASE = """
            SELECT i.id,
                   i.code,
                   i.designation,
                   i.unite_mesure,
                   i.seuil_minimal,
                   i.conditions_conservation,
                   COALESCE(SUM(
                       CASE
                           WHEN l.date_peremption IS NULL
                                OR l.date_peremption >= CURDATE()
                           THEN l.quantite_restante
                           ELSE 0
                       END
                   ), 0) AS quantite_disponible
            FROM ingredient i
            LEFT JOIN lot_ingredient l
                ON l.ingredient_id = i.id
            """;

    public IngredientDao(Database db) {
        super(db, "ingredient", rs -> new Ingredient(
                rs.getLong("id"),
                rs.getString("code"),
                rs.getString("designation"),
                UniteMesure.valueOf(rs.getString("unite_mesure")),
                rs.getBigDecimal("quantite_disponible"),
                rs.getBigDecimal("seuil_minimal"),
                rs.getString("conditions_conservation")
        ));
    }

    @Override
    public Optional<Ingredient> findById(Long id) {
        return queryOne(
                BASE + " WHERE i.id = ? GROUP BY i.id",
                id
        );
    }

    @Override
    public List<Ingredient> findAll() {
        return query(
                BASE + " GROUP BY i.id ORDER BY i.designation"
        );
    }

    @Override
    public List<Ingredient> sousSeuil() {
        return query(
                BASE + """
                         GROUP BY i.id
                         HAVING quantite_disponible < i.seuil_minimal
                         ORDER BY i.designation
                        """
        );
    }

    @Override
    public long creer(IngredientRequest r) {
        return insert("""
                INSERT INTO ingredient (
                    code,
                    designation,
                    unite_mesure,
                    seuil_minimal,
                    conditions_conservation
                )
                VALUES (?, ?, ?, ?, ?)
                """,
                r.code().trim(),
                r.designation().trim(),
                r.unite().name(),
                r.seuilOuZero(),
                r.conditionsConservation()
        );
    }

    @Override
    public void modifier(long id, IngredientRequest r) {
        update("""
                UPDATE ingredient
                SET code = ?,
                    designation = ?,
                    unite_mesure = ?,
                    seuil_minimal = ?,
                    conditions_conservation = ?
                WHERE id = ?
                """,
                r.code().trim(),
                r.designation().trim(),
                r.unite().name(),
                r.seuilOuZero(),
                r.conditionsConservation(),
                id
        );
    }
}
