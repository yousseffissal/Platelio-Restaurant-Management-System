package com.restaurant.facturation.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record Paiement(
        long id,
        long factureId,
        Long employeId,
        Long clientId,
        BigDecimal montant,
        LocalDateTime datePaiement,
        ModePaiement modePaiement,
        StatutPaiement statut,
        String referenceTransaction,
        BigDecimal montantRembourse,
        LocalDateTime dateRemboursement,
        String motifRemboursement
) {}
