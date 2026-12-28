package com.restaurant.stock.dto;

import com.restaurant.core.exception.ValidationException;
import java.math.BigDecimal;
import java.util.Set;

public record PerteRequest(long ingredientId, Long lotId, BigDecimal quantite, String motif, String categorie,
        BigDecimal quantiteAttendue) {
    private static final Set<String> CATEGORIES = Set.of("DETERIORATION", "ERREUR_PREPARATION", "GASPILLAGE",
            "CASSE", "AUTRE", "PEREMPTION");

    public PerteRequest(long ingredientId, Long lotId, BigDecimal quantite, String motif) {
        this(ingredientId, lotId, quantite, motif, null, null);
    }

    public void validate() {
        if (ingredientId <= 0 || lotId == null || lotId <= 0 || quantite == null || quantite.signum() <= 0
                || quantite.precision() > 18 || quantite.scale() > 6 || quantite.compareTo(new BigDecimal("1000000000000")) >= 0
                || motif == null || motif.isBlank() || motif.length() > 255)
            throw new ValidationException("Ingrédient, lot, quantité positive et motif (255 caractères maximum) obligatoires");
        if (categorie != null && !CATEGORIES.contains(categorie))
            throw new ValidationException("Catégorie de perte inconnue");
    }

    public String categorieOuAutre() {
        return categorie == null ? "AUTRE" : categorie;
    }
}
