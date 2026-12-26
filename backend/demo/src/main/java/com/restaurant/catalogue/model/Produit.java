package com.restaurant.catalogue.model;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

public record Produit(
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
        boolean estSpecial,
        BigDecimal remisePourcentage,
        BigDecimal remiseConfiguree,
        BigDecimal prixEffectif,
        List<LigneRecette> recette,
        int quantiteMinPromotion,
        int quantiteMinRemiseConfiguree,
        List<OffrePromotion> promotions
) {
    public Produit {
        disponible = disponibleManuellement && categorieActive;
        remiseConfiguree = remiseConfiguree == null ? BigDecimal.ZERO : remiseConfiguree;
        quantiteMinRemiseConfiguree = remiseConfiguree.signum() == 0 ? 1 : Math.max(1, quantiteMinRemiseConfiguree);
        // Prix promotionnels arrondis côté serveur, du meilleur rabais au plus faible.
        promotions = promotions == null ? List.of() : promotions.stream()
                .map(o -> o.avecPrix(prixUnitaire))
                .sorted(Comparator.comparing(OffrePromotion::pourcentage).reversed()
                        .thenComparingInt(OffrePromotion::quantiteMin))
                .toList();
        OffrePromotion meilleure = promotions.isEmpty() ? null : promotions.get(0);
        remisePourcentage = meilleure == null ? BigDecimal.ZERO : meilleure.pourcentage();
        quantiteMinPromotion = meilleure == null ? 1 : meilleure.quantiteMin();
        // Prix annoncé pour la meilleure offre, pas nécessairement le prix payé.
        prixEffectif = meilleure == null ? prixUnitaire : meilleure.prixRemise();
        recette = recette == null ? List.of() : List.copyOf(recette);
    }

    // Toute la quantité bénéficie de la meilleure offre dont le seuil est atteint.
    public BigDecimal prixPourQuantite(long quantite) {
        return promotions.stream().filter(o -> quantite >= o.quantiteMin())
                .findFirst().map(OffrePromotion::prixRemise).orElse(prixUnitaire);
    }

    public Produit avecImage(String image) {
        return new Produit(id, nom, description, prixUnitaire, categorie, disponibleManuellement,
                tempsPreparationEstimeMin, image, categorieId, categorieNom, categorieActive, disponible,
                estSpecial, remisePourcentage, remiseConfiguree, prixEffectif, recette,
                quantiteMinPromotion, quantiteMinRemiseConfiguree, promotions);
    }

    public Produit avecCatalogue(boolean special, BigDecimal configuree, int quantiteConfiguree,
                                  List<OffrePromotion> offres, List<LigneRecette> lignes) {
        return new Produit(id, nom, description, prixUnitaire, categorie, disponibleManuellement,
                tempsPreparationEstimeMin, imageUrl, categorieId, categorieNom, categorieActive, disponible,
                special, null, configuree, null, lignes, 1, quantiteConfiguree, offres);
    }
}
