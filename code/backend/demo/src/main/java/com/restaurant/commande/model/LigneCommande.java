package com.restaurant.commande.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record LigneCommande(
        long id,
        long commandeId,
        long produitId,
        Long posteCuisineId,
        int quantite,
        BigDecimal prixUnitaireApplique,
        String instructionsParticulieres,
        StatutPreparation statutPreparation,
        LocalDateTime debutPreparation,
        LocalDateTime finPreparation
) {
    public BigDecimal sousTotal() {
        return prixUnitaireApplique.multiply(BigDecimal.valueOf(quantite));
    }
}
