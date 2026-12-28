package com.restaurant.catalogue.dto;

import com.restaurant.core.exception.ValidationException;

public record DisponibiliteProduitRequest(Boolean disponibleManuellement) {
    public boolean valeur() {
        if (disponibleManuellement == null)
            throw new ValidationException("Disponibilité obligatoire");
        return disponibleManuellement;
    }
}
