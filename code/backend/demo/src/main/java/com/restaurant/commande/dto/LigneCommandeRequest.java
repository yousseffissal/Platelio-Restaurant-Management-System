package com.restaurant.commande.dto;

import com.restaurant.core.exception.ValidationException;
import java.math.BigDecimal;

public record LigneCommandeRequest(
        Long produitId,
        Long posteCuisineId,
        Integer quantite,
        BigDecimal prixUnitaireApplique,
        String instructionsParticulieres, java.util.List<Long> ingredientsExclus
) {
    public LigneCommandeRequest(Long produitId, Long posteCuisineId, Integer quantite, BigDecimal prixUnitaireApplique,
            String instructionsParticulieres) {
        this(produitId, posteCuisineId, quantite, prixUnitaireApplique, instructionsParticulieres, java.util.List.of());
    }

    public void validate() {
        if (produitId == null || produitId <= 0) {
            throw new ValidationException("Produit obligatoire");
        }
        if (posteCuisineId != null && posteCuisineId <= 0) {
            throw new ValidationException("Poste cuisine invalide");
        }
        if (quantite == null || quantite <= 0) {
            throw new ValidationException("Quantité invalide");
        }
        if (prixUnitaireApplique == null || prixUnitaireApplique.compareTo(BigDecimal.ZERO) < 0) {
            throw new ValidationException("Prix unitaire invalide");
        }
        if (instructionsParticulieres != null && instructionsParticulieres.length() > 255) {
            throw new ValidationException("Instructions : 255 caractères maximum");
        }
    }
}
