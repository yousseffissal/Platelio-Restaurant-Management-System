package com.restaurant.facturation.dto;

import com.restaurant.facturation.model.Facture;
import com.restaurant.facturation.model.Paiement;
import java.math.BigDecimal;
import java.util.List;

public record FactureDetailDto(
        Facture facture,
        List<Paiement> paiements,
        BigDecimal resteAPayer
) {
    public static FactureDetailDto of(Facture f, List<Paiement> paiements) {
        return new FactureDetailDto(f, paiements, f.getResteAPayer());
    }
}
