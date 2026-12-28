package com.restaurant.livraison.dto;

import com.restaurant.core.exception.ValidationException;

public record LivraisonRequest(
        Long commandeId,
        Long employeId,
        String adresseLivraison,
        String telephoneContact,
        String instructionsClient
) {
    public void validate() {
        if (commandeId == null || commandeId <= 0) {
            throw new ValidationException("Commande obligatoire");
        }
        if (employeId != null && employeId <= 0) {
            throw new ValidationException("Employé invalide");
        }
        if (adresseLivraison == null || adresseLivraison.isBlank()) {
            throw new ValidationException("Adresse de livraison obligatoire");
        }
        if (adresseLivraison.length() > 255) {
            throw new ValidationException("Adresse : 255 caractères maximum");
        }
        if (telephoneContact == null || telephoneContact.isBlank()) {
            throw new ValidationException("Téléphone de contact obligatoire");
        }
        if (telephoneContact.length() > 20) {
            throw new ValidationException("Téléphone : 20 caractères maximum");
        }
        if (instructionsClient != null && instructionsClient.length() > 255) {
            throw new ValidationException("Instructions : 255 caractères maximum");
        }
    }
}
