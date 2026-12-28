package com.restaurant.catalogue.dto;

import com.restaurant.catalogue.model.CategorieProduit;
import com.restaurant.catalogue.media.ProduitImageStorage;
import com.restaurant.catalogue.model.CategorieCatalogue;
import com.restaurant.catalogue.model.Produit;
import com.restaurant.core.exception.ValidationException;
import java.math.BigDecimal;
import java.util.List;
import com.restaurant.catalogue.model.LigneRecette;
import java.net.URI;
import java.util.regex.Pattern;

public record ProduitRequest(
        String nom,
        String description,
        BigDecimal prixUnitaire,
        CategorieProduit categorie,
        Boolean disponibleManuellement,
        Integer tempsPreparationEstimeMin,
        String imageUrl,
        Long categorieId,
        Boolean estSpecial,
        BigDecimal remisePourcentage,
        List<LigneRecette> recette,
        Integer quantiteMinPromotion
) {
    private static final BigDecimal PRIX_MAX = new BigDecimal("99999999.99");
    private static final Pattern IMAGE_LOCALE = Pattern.compile(
            "/images/produits/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+\\.(?:jpe?g|png|webp|avif)",
            Pattern.CASE_INSENSITIVE);

    public ProduitRequest(String nom, String description, BigDecimal prixUnitaire, CategorieProduit categorie,
                          Boolean disponibleManuellement, Integer tempsPreparationEstimeMin, String imageUrl,
                          Long categorieId, Boolean estSpecial, BigDecimal remisePourcentage, List<LigneRecette> recette) {
        this(nom, description, prixUnitaire, categorie, disponibleManuellement, tempsPreparationEstimeMin,
                imageUrl, categorieId, estSpecial, remisePourcentage, recette, null);
    }

    public Produit versProduit(long id, CategorieCatalogue classe) {
        if (id < 0) throw new ValidationException("Identifiant produit invalide");
        if (nom == null || nom.isBlank() || nom.strip().length() > 120)
            throw new ValidationException("Nom obligatoire : 120 caractères maximum");
        if (description != null && description.length() > 4000)
            throw new ValidationException("Description : 4000 caractères maximum");
        if (prixUnitaire == null || prixUnitaire.signum() < 0
                || prixUnitaire.compareTo(PRIX_MAX) > 0
                || prixUnitaire.stripTrailingZeros().scale() > 2)
            throw new ValidationException("Prix invalide : entre 0 et 99999999.99, deux décimales maximum");
        if (classe == null || classe.id() <= 0 || classe.type() == null)
            throw new ValidationException("Catégorie obligatoire ou invalide");
        if (categorieId != null && categorieId.longValue() != classe.id())
            throw new ValidationException("Identifiant catégorie incohérent");
        if (categorie != null && categorie != classe.type())
            throw new ValidationException("Le type ne correspond pas à la catégorie");
        if (disponibleManuellement == null)
            throw new ValidationException("Disponibilité obligatoire");
        if (tempsPreparationEstimeMin == null || tempsPreparationEstimeMin < 0
                || tempsPreparationEstimeMin > 1440)
            throw new ValidationException("Temps de préparation : 0 à 1440 minutes");

        if (remisePourcentage != null && (remisePourcentage.signum() < 0
                || remisePourcentage.compareTo(new BigDecimal("100")) > 0
                || remisePourcentage.stripTrailingZeros().scale() > 0))
            throw new ValidationException("Remise : un pourcentage entier de 0 à 100");

        if (quantiteMinPromotion != null && (quantiteMinPromotion < 1 || quantiteMinPromotion > 99))
            throw new ValidationException("Quantité minimale de la remise : entier de 1 à 99");

        return new Produit(id, nom.strip(), texteFacultatif(description),
                prixUnitaire.stripTrailingZeros().setScale(2), classe.type(),
                disponibleManuellement, tempsPreparationEstimeMin, imageValide(imageUrl),
                classe.id(), classe.nom(), classe.actif(), disponibleManuellement && classe.actif(),
                Boolean.TRUE.equals(estSpecial), null, null, null, List.of(), 1, 1, List.of());
    }

    private static String texteFacultatif(String valeur) {
        return valeur == null || valeur.isBlank() ? null : valeur.strip();
    }

    private static String imageValide(String valeur) {
        String image = texteFacultatif(valeur);
        if (image == null) return null;
        if (image.length() > 500)
            throw new ValidationException("Image : 500 caractères maximum");

        if (IMAGE_LOCALE.matcher(image).matches() || ProduitImageStorage.estUrlGeree(image)) return image;

        try {
            URI uri = URI.create(image);
            if ("https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null
                    && uri.getUserInfo() == null && uri.getFragment() == null) {
                return image;
            }
        } catch (IllegalArgumentException ignored) {
            // L'erreur métier ci-dessous est volontairement commune.
        }
        throw new ValidationException("Image : URL HTTPS, chemin frontal ou image gérée valide attendu");
    }
}
