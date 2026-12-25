package com.restaurant.catalogue.model;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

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
        boolean disponible,
        boolean estSpecial,
        BigDecimal remisePourcentage,
        BigDecimal remiseConfiguree,
        BigDecimal prixEffectif,
        List<LigneRecette> recette
) {
    public Produit {
        disponible = disponibleManuellement && categorieActive;
        remisePourcentage = remisePourcentage == null ? BigDecimal.ZERO : remisePourcentage;
        remiseConfiguree = remiseConfiguree == null ? BigDecimal.ZERO : remiseConfiguree;
        // Même calcul pour le catalogue, le panier et la création de commande.
        prixEffectif = prixUnitaire.multiply(BigDecimal.ONE.subtract(remisePourcentage.movePointLeft(2)))
                .setScale(2, RoundingMode.HALF_UP);
        recette = recette == null ? List.of() : List.copyOf(recette);
    }

    public Produit avecImage(String image) {
        return new Produit(id, nom, description, prixUnitaire, categorie, disponibleManuellement,
                tempsPreparationEstimeMin, image, categorieId, categorieNom, categorieActive, disponible,
                estSpecial, remisePourcentage, remiseConfiguree, null, recette);
    }

    public Produit avecCatalogue(boolean special, BigDecimal remise, BigDecimal configuree, List<LigneRecette> lignes) {
        return new Produit(id, nom, description, prixUnitaire, categorie, disponibleManuellement,
                tempsPreparationEstimeMin, imageUrl, categorieId, categorieNom, categorieActive, disponible,
                special, remise, configuree, null, lignes);
    }
}
