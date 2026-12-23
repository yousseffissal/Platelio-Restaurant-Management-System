package com.restaurant.catalogue.model;

import java.math.BigDecimal;

public record Produit(
        long id,
        String nom,
        String description,
        BigDecimal prixUnitaire,
        CategorieProduit categorie,
        boolean disponibleManuellement,
        int tempsPreparationEstimeMin,
        String imageUrl,
        long categorieId,
        String categorieNom,
        boolean categorieActive,
        boolean disponible
) {
    public Produit {
        // Ce champ exposé au frontend est toujours dérivé, jamais choisi par le navigateur.
        disponible = disponibleManuellement && categorieActive;
    }

    public Produit avecImage(String image) {
        return new Produit(id, nom, description, prixUnitaire, categorie, disponibleManuellement,
                tempsPreparationEstimeMin, image, categorieId, categorieNom, categorieActive, disponible);
    }
}
