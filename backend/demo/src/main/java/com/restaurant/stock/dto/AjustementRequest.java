package com.restaurant.stock.dto;

import com.restaurant.core.exception.ValidationException;
import java.math.BigDecimal;

public record AjustementRequest(long ingredientId, BigDecimal quantiteReelle, String motif) {
    public void validate() {
        if (ingredientId <= 0 || quantiteReelle == null || quantiteReelle.signum() < 0 || motif == null || motif.isBlank())
            throw new ValidationException("Ingrédient, quantité réelle et motif obligatoires");
    }
}
