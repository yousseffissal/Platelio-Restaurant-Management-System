package com.restaurant.cuisine.dto;

import com.restaurant.core.exception.ValidationException;

public record PosteCuisineRequest(
        String nom,
        String categorieAssociee
) {
    public void validate() {
        if (nom == null || nom.isBlank()) {
            throw new ValidationException("Nom du poste obligatoire");
        }
        if (nom.length() > 60) {
            throw new ValidationException("Nom : 60 caractères maximum");
        }
        if (categorieAssociee == null || categorieAssociee.isBlank()) {
            throw new ValidationException("Catégorie associée obligatoire");
        }
        if (categorieAssociee.length() > 20) {
            throw new ValidationException("Catégorie : 20 caractères maximum");
        }
    }
}