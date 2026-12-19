package com.restaurant.catalogue.dto;

import com.restaurant.core.exception.ValidationException;

public record ActivationCategorieRequest(Boolean actif) {
    public boolean valeur() {
        if (actif == null) throw new ValidationException("État actif obligatoire");
        return actif;
    }
}
