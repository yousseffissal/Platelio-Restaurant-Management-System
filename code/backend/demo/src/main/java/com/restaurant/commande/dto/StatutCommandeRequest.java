package com.restaurant.commande.dto;

import com.restaurant.commande.model.StatutCommande;
import com.restaurant.core.exception.ValidationException;

public record StatutCommandeRequest(
        StatutCommande statut,
        String descriptionChangement
) {
    public void validate() {
        if (statut == null) {
            throw new ValidationException("Statut obligatoire");
        }
        if (descriptionChangement != null && descriptionChangement.length() > 255) {
            throw new ValidationException("Description : 255 caractères maximum");
        }
    }
}
