package com.restaurant.fournisseur.dao;

import com.restaurant.fournisseur.model.CommandeFournisseur;
import com.restaurant.fournisseur.model.StatutCommandeFournisseur;
import java.util.List;
import java.util.Optional;

public interface CommandeFournisseurRepository {
    Optional<CommandeFournisseur> findById(Long id);
    Optional<CommandeFournisseur> lockById(long id);
    List<CommandeFournisseur> lister(StatutCommandeFournisseur statut, Long fournisseurId);
    String prochaineReference();
    long creer(CommandeFournisseur c);
    void mettreAJour(CommandeFournisseur c);
}
