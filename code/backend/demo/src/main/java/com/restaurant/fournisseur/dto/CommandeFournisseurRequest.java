package com.restaurant.fournisseur.dto;

import com.restaurant.core.exception.ValidationException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;

public record CommandeFournisseurRequest(long fournisseurId, LocalDate dateLivraisonPrevue, List<LigneRequest> lignes) {
    public void validate() {
        if (fournisseurId <= 0 || lignes == null || lignes.isEmpty() || lignes.size() > 100)
            throw new ValidationException("Fournisseur et 1 à 100 lignes obligatoires");
        if (dateLivraisonPrevue != null && dateLivraisonPrevue.isBefore(LocalDate.now()))
            throw new ValidationException("La date de livraison ne peut pas être passée");
        var ids = new HashSet<Long>();
        for (LigneRequest l : lignes) {
            if (l == null || l.ingredientId() <= 0 || !ids.add(l.ingredientId())
                    || l.quantite() == null || l.quantite().signum() <= 0
                    || l.quantite().compareTo(new BigDecimal("1000000000")) > 0 || l.quantite().stripTrailingZeros().scale() > 3
                    || l.prixUnitaire() == null || l.prixUnitaire().signum() < 0
                    || l.prixUnitaire().compareTo(new BigDecimal("99999999.99")) > 0 || l.prixUnitaire().stripTrailingZeros()
                    .scale() > 6)
                throw new ValidationException("Ingrédients uniques, quantités positives (3 décimales max) et prix valides par unité de stock (6 décimales max) obligatoires");
        }
    }
}
