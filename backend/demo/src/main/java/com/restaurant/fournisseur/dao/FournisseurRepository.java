package com.restaurant.fournisseur.dao;

import com.restaurant.fournisseur.dto.FournisseurRequest;
import com.restaurant.fournisseur.model.Fournisseur;
import java.util.List;
import java.util.Optional;

public interface FournisseurRepository {
    Optional<Fournisseur> findById(Long id);
    List<Fournisseur> findAll();
    long creer(FournisseurRequest r);
    void modifier(long id, FournisseurRequest r);
}
