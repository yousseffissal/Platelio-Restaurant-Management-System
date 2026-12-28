package com.restaurant.facturation.dto;

import com.restaurant.facturation.model.Facture;
import com.restaurant.facturation.model.Paiement;
import java.math.BigDecimal;
import java.util.List;

public record FactureDetailDto(
        Facture facture,
        List<Paiement> paiements,
        BigDecimal resteAPayer,
        String numeroCommande,
        String modeConsommation,
        String statutCommande
) {
    public static FactureDetailDto of(Facture f, List<Paiement> paiements) {
        return new FactureDetailDto(f, paiements, f.getResteAPayer(), null, null, null);
    }

    public static FactureDetailDto of(
            Facture f,
            List<Paiement> paiements,
            String numeroCommande,
            String modeConsommation,
            String statutCommande
    ) {
        return new FactureDetailDto(
                f,
                paiements,
                f.getResteAPayer(),
                numeroCommande,
                modeConsommation,
                statutCommande
        );
    }
}
