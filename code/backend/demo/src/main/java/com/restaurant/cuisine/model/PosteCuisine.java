package com.restaurant.cuisine.model;

public record PosteCuisine(
        long id,
        String nom,
        String categorieAssociee,
        int chargeActuelle
) {}
