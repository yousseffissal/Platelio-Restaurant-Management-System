package com.restaurant.facturation.dto;

import com.restaurant.core.exception.ValidationException;
import java.math.BigDecimal;

public record RemboursementRequest(
        BigDecimal montant,
        String motif, String matriculeResponsable, String motDePasseResponsable, String codeAutorisation
) {
    public void validate() {
        if (montant == null || montant.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ValidationException("Le montant du remboursement doit être strictement positif");
        }
        if (motif == null || motif.isBlank()) {
            throw new ValidationException("Motif de remboursement obligatoire");
        }
        if (motif.length() > 255) {
            throw new ValidationException("Motif : 255 caractères maximum");
        }
    }
}
