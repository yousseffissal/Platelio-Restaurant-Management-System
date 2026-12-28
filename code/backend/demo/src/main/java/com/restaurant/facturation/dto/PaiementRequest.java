package com.restaurant.facturation.dto;

import com.restaurant.core.exception.ValidationException;
import com.restaurant.facturation.model.ModePaiement;
import java.math.BigDecimal;

public record PaiementRequest(
        Long clientId,
        BigDecimal montant,
        ModePaiement modePaiement,
        String referenceTransaction
) {
    public void validate() {
        if (clientId != null && clientId <= 0) {
            throw new ValidationException("Client invalide");
        }
        if (montant == null || montant.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ValidationException("Le montant doit être strictement positif");
        }
        if (modePaiement == null) {
            throw new ValidationException("Mode de paiement obligatoire");
        }
        if (referenceTransaction != null && referenceTransaction.length() > 80) {
            throw new ValidationException("Référence : 80 caractères maximum");
        }
    }
}
