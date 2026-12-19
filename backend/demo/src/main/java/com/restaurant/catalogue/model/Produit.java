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
        String imageUrl
) {}
