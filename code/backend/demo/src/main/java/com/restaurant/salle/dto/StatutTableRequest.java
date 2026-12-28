package com.restaurant.salle.dto;

import com.restaurant.core.exception.ValidationException;
import com.restaurant.salle.model.StatutTable;

public record StatutTableRequest(StatutTable statut) {
    public void validate() {
        if (statut == null) throw new ValidationException("Statut obligatoire");
    }
}
