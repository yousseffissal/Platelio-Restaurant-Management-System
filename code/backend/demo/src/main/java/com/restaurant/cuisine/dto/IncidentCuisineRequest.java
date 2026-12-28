package com.restaurant.cuisine.dto;

import com.restaurant.core.exception.ValidationException;
import com.restaurant.cuisine.model.TypeIncident;

public record IncidentCuisineRequest(
        Long commandeId,
        TypeIncident type,
        String description
) {
    public void validate() {
        if (commandeId == null || commandeId <= 0) {
            throw new ValidationException("Commande obligatoire");
        }
        if (type == null) {
            throw new ValidationException("Type d'incident obligatoire");
        }
    }
}
