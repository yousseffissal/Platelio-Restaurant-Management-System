package com.restaurant.commande.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record Commande(
        long id,
        String numeroUnique,
        LocalDateTime dateCreation,
        ModeConsommation modeConsommation,
        StatutCommande statut,
        BigDecimal fraisLivraison,
        BigDecimal montantTotal,
        int estimationPreparationMin,
        Long employeId,
        Long clientId,
        Long tableId,
        Long reservationId
) {}