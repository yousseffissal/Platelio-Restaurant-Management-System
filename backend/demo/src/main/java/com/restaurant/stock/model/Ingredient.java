package com.restaurant.stock.model;

import com.restaurant.core.exception.ValidationException;
import java.math.BigDecimal;

/** quantiteDisponible = somme des lots non périmés (calculée par la base). */
public record Ingredient(long id, String code, String designation, UniteMesure unite, BigDecimal quantiteDisponible,
                         BigDecimal seuilMinimal, String conditionsConservation) {
    public Ingredient {
        if (code == null || code.isBlank() || designation == null || designation.isBlank() || unite == null)
            throw new ValidationException("Code, désignation et unité obligatoires");
        if (quantiteDisponible == null) quantiteDisponible = BigDecimal.ZERO;
        if (seuilMinimal == null) seuilMinimal = BigDecimal.ZERO;
    }
    public boolean estSousSeuilMinimal() { return quantiteDisponible.compareTo(seuilMinimal) < 0; }
}
