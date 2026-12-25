package com.restaurant.fournisseur.model;

import com.restaurant.core.exception.ValidationException;

public record Fournisseur(long id, String raisonSociale, String adresse, String telephone, String email, int delaiLivraisonJours) {
    public Fournisseur {
        if (raisonSociale == null || raisonSociale.isBlank()) throw new ValidationException("Raison sociale obligatoire");
        if (delaiLivraisonJours < 0) throw new ValidationException("Délai de livraison invalide");
    }
}
