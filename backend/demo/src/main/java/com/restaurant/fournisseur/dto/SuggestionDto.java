package com.restaurant.fournisseur.dto;

import com.restaurant.stock.model.UniteMesure;
import java.math.BigDecimal;

public record SuggestionDto(long ingredientId, String designation, UniteMesure unite, BigDecimal quantiteSuggeree) {}
