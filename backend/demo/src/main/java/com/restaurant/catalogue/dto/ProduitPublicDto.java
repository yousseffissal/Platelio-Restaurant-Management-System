package com.restaurant.catalogue.dto;

import com.restaurant.catalogue.model.CategorieProduit;
import com.restaurant.catalogue.model.Produit;
import com.restaurant.catalogue.model.OffrePromotion;
import java.math.BigDecimal;
import java.util.List;
import com.restaurant.catalogue.model.LigneRecette;

// Le prix annoncé est soumis au seuil ; les offres permettent de choisir le tarif éligible.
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
        long nombreEvaluations,
        boolean estSpecial,
        BigDecimal remisePourcentage,
        BigDecimal prixEffectif,
        List<String> ingredients,
        List<LigneRecette> composition,
        int quantiteMinPromotion,
        List<OffrePromotion> promotions
) {
    public static ProduitPublicDto from(Produit p, StatistiquesEvaluation stats) {
        return new ProduitPublicDto(p.id(), p.nom(), p.description(), p.prixUnitaire(),
                p.categorie(), p.disponibleManuellement(), p.tempsPreparationEstimeMin(),
                p.imageUrl(), p.categorieId(), p.categorieNom(), p.categorieActive(),
                p.disponible(), stats.noteMoyenne(), stats.nombreEvaluations(), p.estSpecial(), p.remisePourcentage(),
                p.prixEffectif(), p.recette().stream().map(LigneRecette::designation).distinct().toList(),
                p.recette(), p.quantiteMinPromotion(), p.promotions());
    }
}

