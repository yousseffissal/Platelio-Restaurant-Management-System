package com.restaurant.stock.model;

import com.restaurant.core.exception.ValidationException;
import java.math.BigDecimal;
import java.time.LocalDate;

public record NouveauLot(long ingredientId, String numeroLot, BigDecimal quantite, LocalDate dateReception,
                         LocalDate datePeremption, Long fournisseurId, BigDecimal prixUnitaireAchat, Long commandeFournisseurId) {
    public NouveauLot {
        if (numeroLot == null || numeroLot.isBlank() || quantite == null || quantite.signum() <= 0)
            throw new ValidationException("Numéro de lot et quantité positive obligatoires");
        if (prixUnitaireAchat == null) prixUnitaireAchat = BigDecimal.ZERO;
    }
}
