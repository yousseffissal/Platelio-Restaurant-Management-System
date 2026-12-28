package com.restaurant.catalogue.model;

import java.math.BigDecimal;

/** Composition d'une portion. L'identifiant peut être absent lors de l'ajout d'un ingrédient. */
public record LigneRecette(Long ingredientId, String designation, BigDecimal quantite, String unite, boolean retirable) {
    public LigneRecette(Long ingredientId, String designation, BigDecimal quantite, String unite) {
        this(ingredientId, designation, quantite, unite, false);
    }
}
