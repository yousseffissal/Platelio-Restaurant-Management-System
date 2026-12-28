package com.restaurant.facturation.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record Facture(
        long id,
        long commandeId,
        Long promotionId,
        String numeroFacture,
        LocalDateTime dateEmission,
        BigDecimal sousTotal,
        BigDecimal montantRemises,
        BigDecimal fraisLivraison,
        BigDecimal montantNetAPayer,
        BigDecimal montantPaye,
        StatutFacture statut, BigDecimal fraisReservation
) {
    public Facture(long id, long commandeId, Long promotionId, String numeroFacture, LocalDateTime dateEmission,
            BigDecimal sousTotal, BigDecimal montantRemises, BigDecimal fraisLivraison, BigDecimal montantNetAPayer,
            BigDecimal montantPaye, StatutFacture statut) {
        this(id, commandeId, promotionId, numeroFacture, dateEmission, sousTotal, montantRemises, fraisLivraison,
                montantNetAPayer, montantPaye, statut, BigDecimal.ZERO);
    }

    public BigDecimal getResteAPayer() {
        if (statut == StatutFacture.REMBOURSEE) return BigDecimal.ZERO;
        return montantNetAPayer.subtract(montantPaye).max(BigDecimal.ZERO);
    }

    public boolean estSoldee() {
        return getResteAPayer().compareTo(BigDecimal.ZERO) == 0;
    }
}
