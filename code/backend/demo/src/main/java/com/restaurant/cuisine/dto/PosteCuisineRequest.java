package com.restaurant.cuisine.dto;

import com.restaurant.core.exception.ValidationException;
import java.util.Set;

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
        if (!Set.of("ENTREE", "PLAT", "DESSERT", "BOISSON", "ACCOMPAGNEMENT", "AUTRE")
                .contains(categorieAssociee.trim())) {
            throw new ValidationException("Catégorie associée inconnue");
        }
    }
}
