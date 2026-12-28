package com.restaurant.fournisseur.dto;

import com.restaurant.fournisseur.model.StatutCommandeFournisseur;
import com.restaurant.fournisseur.model.InvitationFournisseur.Decision;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Vue publique limitée au bon concerné, aucune donnée de stock ou d'employé. */
public record BonCommandeDto(String reference, String fournisseur, LocalDate dateCreation,
        LocalDate dateLivraisonPrevue, BigDecimal montantTotal, StatutCommandeFournisseur statut,
        Decision decision, LocalDateTime expireLe, boolean peutRepondre, List<Article> articles) {
    public record Article(String designation, String unite, BigDecimal quantite, BigDecimal prixUnitaire) {}
}
