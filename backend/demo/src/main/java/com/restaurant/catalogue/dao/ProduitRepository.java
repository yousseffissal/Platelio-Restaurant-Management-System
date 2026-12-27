package com.restaurant.catalogue.dao;

import com.restaurant.catalogue.model.CategorieProduit;
import com.restaurant.catalogue.model.Produit;
import com.restaurant.core.PageResult;
import java.util.Optional;
import java.util.List;

public interface ProduitRepository {
    Optional<Produit> findById(Long id);
    Optional<Produit> lockById(long id);
    PageResult<Produit> rechercher(String q, CategorieProduit categorie, Long categorieId, Boolean disponible,
                                  Boolean special, Boolean promotion, int page, int taille);
    List<Produit> tendances(int limite);
    List<Produit> nouveautes(int limite);
    long creer(Produit produit);
    void modifier(Produit produit);
    void changerDisponibilite(long id, boolean disponible);
    void changerImage(long id, String imageUrl);
}
