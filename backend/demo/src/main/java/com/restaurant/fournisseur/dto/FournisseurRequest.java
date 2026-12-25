package com.restaurant.fournisseur.dto;

import com.restaurant.core.exception.ValidationException;

public record FournisseurRequest(String raisonSociale, String adresse, String telephone, String email, int delaiLivraisonJours) {
    public void validate() {
        if (raisonSociale == null || raisonSociale.isBlank()) throw new ValidationException("Raison sociale obligatoire");
        if (delaiLivraisonJours < 0) throw new ValidationException("Délai de livraison invalide");
        if (email != null && !email.isBlank() && !email.contains("@")) throw new ValidationException("Email invalide");
    }
}
