package com.restaurant.catalogue.dto;

import com.restaurant.catalogue.model.CategorieProduit;
import com.restaurant.catalogue.model.Produit;
import java.math.BigDecimal;

// Le contrat du catalogue reste identique, avec deux indicateurs publics supplémentaires.
public record ProduitPublicDto(
        long id,
        String nom,
        String description,
        BigDecimal prixUnitaire,
        CategorieProduit categorie,
        boolean disponibleManuellement,
        int tempsPreparationEstimeMin,
        String imageUrl,
        long categorieId,
        String categorieNom,
        boolean categorieActive,
        boolean disponible,
        BigDecimal noteMoyenne,
        long nombreEvaluations
) {
    public static ProduitPublicDto from(Produit p, StatistiquesEvaluation stats) {
        return new ProduitPublicDto(p.id(), p.nom(), p.description(), p.prixUnitaire(),
                p.categorie(), p.disponibleManuellement(), p.tempsPreparationEstimeMin(),
                p.imageUrl(), p.categorieId(), p.categorieNom(), p.categorieActive(),
                p.disponible(), stats.noteMoyenne(), stats.nombreEvaluations());
    }
}
