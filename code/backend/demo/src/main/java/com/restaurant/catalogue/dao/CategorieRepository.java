package com.restaurant.catalogue.dao;

import com.restaurant.catalogue.model.CategorieCatalogue;
import com.restaurant.catalogue.model.CategorieProduit;
import java.util.List;
import java.util.Optional;

public interface CategorieRepository {
    Optional<CategorieCatalogue> findById(Long id);
    Optional<CategorieCatalogue> lockById(long id);
    Optional<CategorieCatalogue> findParDefaut(CategorieProduit type);
    Optional<CategorieCatalogue> findByNom(String nom);
    List<CategorieCatalogue> lister(boolean uniquementActives);
    long creer(String nom, CategorieProduit type);
    void renommer(long id, String nom);
    void changerActivation(long id, boolean actif);
}
