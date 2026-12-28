package com.restaurant.fournisseur.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.fournisseur.dto.FournisseurRequest;
import com.restaurant.fournisseur.model.Fournisseur;

public class FournisseurDao extends GenericDao<Fournisseur, Long> implements FournisseurRepository {
    public FournisseurDao(Database db) {
        super(db, "fournisseur", rs -> new Fournisseur(rs.getLong("id"), rs.getString("raison_sociale"), rs.getString("adresse"),
                rs.getString("telephone"), rs.getString("email"), rs.getInt("delai_livraison_prevu_jours")));
    }

    @Override public java.util.List<Fournisseur> findAll() {
        return query("SELECT * FROM fournisseur ORDER BY id DESC");
    }

    public long creer(FournisseurRequest r) {
        return insert("INSERT INTO fournisseur (raison_sociale, adresse, telephone, email, delai_livraison_prevu_jours) VALUES (?,?,?,?,?)",
                r.raisonSociale().trim(), r.adresse(), r.telephone(), r.email(), r.delaiLivraisonJours());
    }

    public void modifier(long id, FournisseurRequest r) {
        update("UPDATE fournisseur SET raison_sociale=?, adresse=?, telephone=?, email=?, delai_livraison_prevu_jours=? WHERE id=?",
                r.raisonSociale().trim(), r.adresse(), r.telephone(), r.email(), r.delaiLivraisonJours(),
                id);
    }
}
