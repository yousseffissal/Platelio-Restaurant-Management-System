package com.restaurant.commande.dto;

import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.core.exception.ValidationException;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record CommandeClientRequest(
        String reference, ModeConsommation modeConsommation,
        String adresseLivraison, String telephoneContact, String instructionsClient,
        List<Article> articles, BigDecimal fraisLivraisonAttendus
) {
    public record Article(Long produitId, Integer quantite, BigDecimal prixAttendu, List<Long> ingredientsExclus) {}

    public UUID verifier() {
        UUID uuid;
        try {
            uuid = UUID.fromString(reference);
        }
        catch (RuntimeException e) {
            throw new ValidationException("Référence de commande invalide");
        }
        if (!uuid.toString().equals(reference)) throw new ValidationException("Référence invalide");
        if (modeConsommation != ModeConsommation.A_EMPORTER && modeConsommation != ModeConsommation.LIVRAISON)
            throw new ValidationException("Choisissez livraison ou à emporter");
        if (articles == null || articles.isEmpty() || articles.size() > 50)
            throw new ValidationException("Panier : 1 à 50 articles distincts");
        var ids = new java.util.HashSet<String>();
        for (Article a : articles) {
            if (a == null || a.produitId() == null || a.produitId() <= 0 ||
                    a.quantite() == null || a.quantite() < 1 || a.quantite() > 99 ||
                    a.prixAttendu() == null || a.prixAttendu().signum() < 0 || !ids.add(a.produitId() + ":" + new java.util.TreeSet<>(a.ingredientsExclus() == null ? List.of() : a.ingredientsExclus())))
                throw new ValidationException("Article, quantité ou prix invalide");
        }
        return uuid;
    }
}
