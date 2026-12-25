package com.restaurant.stock.dto;

import com.restaurant.core.exception.ValidationException;
import java.math.BigDecimal;

/** lotId absent : prélèvement sur les lots dont la péremption est la plus proche. */
public record PerteRequest(long ingredientId, Long lotId, BigDecimal quantite, String motif) {
    public void validate() {
        if (ingredientId <= 0 || quantite == null || quantite.signum() <= 0 || motif == null || motif.isBlank())
            throw new ValidationException("Ingrédient, quantité positive et motif obligatoires");
    }
}
