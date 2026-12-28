package com.restaurant.stock.dto;

import com.restaurant.core.exception.ValidationException;
import com.restaurant.stock.model.UniteMesure;
import java.math.BigDecimal;

public record IngredientRequest(String code, String designation, UniteMesure unite, BigDecimal seuilMinimal,
        String conditionsConservation) {
    public void validate() {
        if (code == null || code.isBlank() || designation == null || designation.isBlank() || unite == null)
            throw new ValidationException("Code, désignation et unité obligatoires");
        if (seuilMinimal != null && seuilMinimal.signum() < 0) throw new ValidationException("Seuil minimal invalide");
    }

    public BigDecimal seuilOuZero() {
        return seuilMinimal == null ? BigDecimal.ZERO : seuilMinimal;
    }
}
