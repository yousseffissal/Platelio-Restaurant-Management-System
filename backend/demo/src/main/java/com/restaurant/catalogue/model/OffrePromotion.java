package com.restaurant.catalogue.model;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Une offre est valable à partir de cette quantité du même produit. */
public record OffrePromotion(BigDecimal pourcentage, int quantiteMin, BigDecimal prixRemise) {
    public OffrePromotion avecPrix(BigDecimal prixUnitaire) {
        BigDecimal prix = prixUnitaire.multiply(BigDecimal.ONE.subtract(pourcentage.movePointLeft(2)))
                .setScale(2, RoundingMode.HALF_UP);
        return new OffrePromotion(pourcentage, quantiteMin, prix);
    }
}
