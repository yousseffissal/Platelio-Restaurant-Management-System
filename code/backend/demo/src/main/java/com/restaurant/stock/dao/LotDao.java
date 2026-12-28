package com.restaurant.stock.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.stock.model.LotIngredient;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public class LotDao extends GenericDao<LotIngredient, Long> implements LotRepository {
    public LotDao(Database db) {
        super(db, "lot_ingredient", rs -> new LotIngredient(rs.getLong("id"), rs.getLong("ingredient_id"),
                rs.getString("numero_lot"),
                rs.getBigDecimal("quantite_initiale"), rs.getBigDecimal("quantite_restante"),
                rs.getObject("date_reception", LocalDate.class), rs.getObject("date_peremption", LocalDate.class),
                rs.getObject("fournisseur_id", Long.class), rs.getBigDecimal("prix_unitaire_achat")));
    }

    public Optional<LotIngredient> lockById(long id) {
        return queryOne("SELECT * FROM lot_ingredient WHERE id = ? FOR UPDATE", id);
    }

    public List<LotIngredient> lister(Long ingredientId) {
        return query("SELECT * FROM lot_ingredient WHERE (? IS NULL OR ingredient_id = ?) ORDER BY date_reception DESC, id DESC LIMIT 500",
                ingredientId, ingredientId);
    }

    public List<LotIngredient> consommables(long ingredientId, boolean inclurePerimes) {
        return query("SELECT * FROM lot_ingredient WHERE ingredient_id = ? AND quantite_restante > 0 "
                + "AND (? OR date_peremption IS NULL OR date_peremption >= ?) ORDER BY date_peremption IS NULL, date_peremption, id FOR UPDATE",
                ingredientId, inclurePerimes, LocalDate.now());
    }

    public List<LotIngredient> procheOuPerimes(LocalDate limite) {
        return query("SELECT * FROM lot_ingredient WHERE quantite_restante > 0 AND date_peremption IS NOT NULL AND date_peremption <= ? ORDER BY date_peremption",
                limite);
    }

    public long creer(LotIngredient l) {
        return insert("INSERT INTO lot_ingredient (ingredient_id, numero_lot, quantite_initiale, quantite_restante, date_reception, date_peremption, fournisseur_id, prix_unitaire_achat) VALUES (?,?,?,?,?,?,?,?)",
                l.ingredientId(), l.numeroLot(), l.quantiteInitiale(), l.quantiteRestante(), l.dateReception(),
                l.datePeremption(),
                l.fournisseurId(), l.prixUnitaireAchat());
    }

    public void changerQuantite(long id, BigDecimal q) {
        update("UPDATE lot_ingredient SET quantite_restante = ? WHERE id = ?", q, id);
    }
}
