package com.restaurant.stock.dto;

import com.restaurant.stock.model.Ingredient;
import com.restaurant.stock.model.UniteMesure;
import java.math.BigDecimal;

public record IngredientDto(long id, String code, String designation, UniteMesure unite, BigDecimal quantiteDisponible,
        BigDecimal seuilMinimal, String conditionsConservation, boolean sousSeuil) {
    public static IngredientDto from(Ingredient i) {
        return new IngredientDto(i.id(), i.code(), i.designation(), i.unite(), i.quantiteDisponible(), i.seuilMinimal(),
                i.conditionsConservation(), i.estSousSeuilMinimal());
    }
}
