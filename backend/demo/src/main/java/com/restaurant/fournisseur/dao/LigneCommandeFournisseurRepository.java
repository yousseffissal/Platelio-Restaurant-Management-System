package com.restaurant.fournisseur.dao;

import com.restaurant.fournisseur.model.LigneCommandeFournisseur;
import java.math.BigDecimal;
import java.util.List;

public interface LigneCommandeFournisseurRepository {
    List<LigneCommandeFournisseur> parCommande(long commandeId);
    long creer(LigneCommandeFournisseur l);
    void changerQuantiteRecue(long id, BigDecimal quantite);
}
