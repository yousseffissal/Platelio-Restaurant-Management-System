package com.restaurant.fournisseur.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.fournisseur.model.LigneCommandeFournisseur;
import java.math.BigDecimal;
import java.util.List;

public class LigneCommandeFournisseurDao extends GenericDao<LigneCommandeFournisseur, Long> implements LigneCommandeFournisseurRepository {
    public LigneCommandeFournisseurDao(Database db) {
        super(db, "ligne_commande_fournisseur", rs -> new LigneCommandeFournisseur(rs.getLong("id"), rs.getLong("commande_fournisseur_id"),
                rs.getLong("ingredient_id"),
                rs.getBigDecimal("quantite_commandee"), rs.getBigDecimal("quantite_recue"), rs.getBigDecimal("prix_unitaire_achat")));
    }

    public List<LigneCommandeFournisseur> parCommande(long commandeId) {
        return query("SELECT * FROM ligne_commande_fournisseur WHERE commande_fournisseur_id = ? ORDER BY id",
                commandeId);
    }

    public long creer(LigneCommandeFournisseur l) {
        return insert("INSERT INTO ligne_commande_fournisseur (commande_fournisseur_id, ingredient_id, quantite_commandee, quantite_recue, prix_unitaire_achat) VALUES (?,?,?,?,?)",
                l.commandeId(), l.ingredientId(), l.quantiteCommandee(), l.quantiteRecue(), l.prixUnitaireAchat());
    }

    public void changerQuantiteRecue(long id, BigDecimal q) {
        update("UPDATE ligne_commande_fournisseur SET quantite_recue = ? WHERE id = ?", q, id);
    }
}
