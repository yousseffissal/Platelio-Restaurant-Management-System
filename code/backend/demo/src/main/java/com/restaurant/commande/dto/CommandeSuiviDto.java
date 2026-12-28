package com.restaurant.commande.dto;

import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.commande.model.StatutCommande;
import com.restaurant.commande.model.StatutPreparation;
import com.restaurant.livraison.model.StatutLivraison;
import java.time.LocalDateTime;
import java.math.BigDecimal;
import java.util.List;

// Projection commune : pas de données personnelles ni de notes internes pour la cuisine.
public record CommandeSuiviDto(
        long id, String numeroUnique, LocalDateTime dateCreation, ModeConsommation modeConsommation,
        StatutCommande statut, BigDecimal montantTotal, BigDecimal fraisLivraison, BigDecimal fraisReservation,
        int estimationPreparationMin, Long tableId,
        List<Article> articles, List<Etape> historique, LivraisonSuivi livraison
) {
    public record Article(long produitId, String nom, int quantite, BigDecimal prixUnitaire,
                          String instructionsParticulieres, StatutPreparation statutPreparation) {}
    public record Etape(LocalDateTime dateHeure, StatutCommande statut, String description) {}
    public record LivraisonSuivi(long id, StatutLivraison statut, Long employeId,
            String adresseLivraison, String telephoneContact, String instructionsClient,
            LocalDateTime heureRecuperation, LocalDateTime heureDepart, LocalDateTime heureRemise,
            String motifEchec) {}
}
