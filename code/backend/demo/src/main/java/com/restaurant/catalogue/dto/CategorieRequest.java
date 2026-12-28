package com.restaurant.catalogue.dto;

import com.restaurant.catalogue.model.CategorieProduit;
import com.restaurant.core.exception.ValidationException;

public record CategorieRequest(String nom, CategorieProduit type) {
    public String nomValide() {
        if (nom == null || nom.isBlank() || nom.strip().length() > 80)
            throw new ValidationException("Nom obligatoire : 80 caractères maximum");
        return nom.strip();
    }

    public CategorieProduit typeValide() {
        if (type == null) throw new ValidationException("Type obligatoire ou invalide");
        return type;
    }
}
