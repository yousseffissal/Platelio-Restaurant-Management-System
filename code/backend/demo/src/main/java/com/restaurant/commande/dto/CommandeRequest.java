package com.restaurant.commande.dto;

import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.core.exception.ValidationException;
import java.math.BigDecimal;
import java.util.List;

public record CommandeRequest(
        ModeConsommation modeConsommation,
        BigDecimal fraisLivraison,
        int estimationPreparationMin,
        Long clientId,
        Long tableId,
        Long reservationId,
        List<LigneCommandeRequest> lignes
) {
    public void validate() {
        if (modeConsommation == null) {
            throw new ValidationException("Mode de consommation obligatoire");
        }
        if (modeConsommation == ModeConsommation.SUR_PLACE && tableId == null) {
            throw new ValidationException("Table obligatoire pour une commande sur place");
        }
        if (fraisLivraison != null && fraisLivraison.compareTo(BigDecimal.ZERO) < 0) {
            throw new ValidationException("Frais de livraison invalides");
        }
        if (estimationPreparationMin < 0) {
            throw new ValidationException("Estimation de préparation invalide");
        }
        if (clientId != null && clientId <= 0) {
            throw new ValidationException("Client invalide");
        }
        if (tableId != null && tableId <= 0) {
            throw new ValidationException("Table invalide");
        }
        if (reservationId != null && reservationId <= 0) {
            throw new ValidationException("Réservation invalide");
        }
        if (lignes == null || lignes.isEmpty()) {
            throw new ValidationException("Au moins une ligne de commande est obligatoire");
        }
        for (LigneCommandeRequest ligne : lignes) {
            if (ligne == null) {
                throw new ValidationException("Ligne de commande invalide");
            }
            ligne.validate();
        }
    }

    public BigDecimal fraisLivraisonOuZero() {
        return fraisLivraison == null ? BigDecimal.ZERO : fraisLivraison;
    }
}
