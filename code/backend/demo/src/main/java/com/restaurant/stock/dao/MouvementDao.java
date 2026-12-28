package com.restaurant.stock.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.stock.model.MouvementStock;
import com.restaurant.stock.model.TypeMouvementStock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class MouvementDao extends GenericDao<MouvementStock, Long> implements MouvementRepository {
    public MouvementDao(Database db) {
        super(db, "mouvement_stock", rs -> new MouvementStock(rs.getLong("id"), rs.getLong("ingredient_id"),
                rs.getObject("lot_id", Long.class),
                TypeMouvementStock.valueOf(rs.getString("type")), rs.getBigDecimal("quantite"), rs.getString("motif"),
                rs.getObject("date_mouvement", LocalDateTime.class), rs.getObject("employe_id", Long.class),
                rs.getObject("commande_id", Long.class), rs.getObject("commande_fournisseur_id", Long.class)));
    }

    public long creer(MouvementStock m) {
        return creer(m, null, null);
    }

    public long creer(MouvementStock m, Long ligneId, String categoriePerte) {
        return insert("""
                INSERT INTO mouvement_stock (ingredient_id, lot_id, type, quantite, motif, date_mouvement,
                    employe_id, commande_id, commande_fournisseur_id, prix_unitaire_snapshot, ligne_commande_id, categorie_perte)
                VALUES (?,?,?,?,?,?,?,?,?,
                  (SELECT CASE WHEN (numero_lot LIKE 'AJUST-%' AND prix_unitaire_achat=0) OR prix_unitaire_achat < 0 THEN NULL ELSE prix_unitaire_achat END FROM lot_ingredient WHERE id = ?),
                  ?,?)
                """, m.ingredientId(), m.lotId(), m.type().name(), m.quantite(), m.motif(), m.dateMouvement(),
                m.employeId(), m.commandeId(), m.commandeFournisseurId(), m.lotId(), ligneId, categoriePerte);
    }

    public List<MouvementStock> chercher(Long ingredientId, TypeMouvementStock type, LocalDate debut, LocalDate fin) {
        String t = type == null ? null : type.name();
        return query("SELECT * FROM mouvement_stock WHERE (? IS NULL OR ingredient_id = ?) AND (? IS NULL OR type = ?) "
                + "AND date_mouvement >= ? AND date_mouvement < ? ORDER BY date_mouvement DESC, id DESC LIMIT 500",
                ingredientId, ingredientId, t, t, debut.atStartOfDay(), fin.plusDays(1).atStartOfDay());
    }
}
