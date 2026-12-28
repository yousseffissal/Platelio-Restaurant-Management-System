package com.restaurant.fournisseur.dto;

import com.restaurant.core.exception.ValidationException;
import com.restaurant.fournisseur.model.StatutCommandeFournisseur;

public record StatutRequest(StatutCommandeFournisseur statut) {
    public void validate() {
        if (statut == null) throw new ValidationException("Statut obligatoire");
    }
}
