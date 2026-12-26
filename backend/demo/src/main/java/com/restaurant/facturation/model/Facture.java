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
        StatutFacture statut
) {
    public BigDecimal getResteAPayer() {
        return montantNetAPayer.subtract(montantPaye).max(BigDecimal.ZERO);
    }

    public boolean estSoldee() {
        return getResteAPayer().compareTo(BigDecimal.ZERO) == 0;
    }
}
