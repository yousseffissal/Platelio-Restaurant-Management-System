package com.restaurant.stock.dto;

import com.restaurant.stock.model.MouvementStock;
import com.restaurant.stock.model.TypeMouvementStock;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record MouvementDto(long id, long ingredientId, Long lotId, TypeMouvementStock type, BigDecimal quantite,
        String motif,
        LocalDateTime dateMouvement, Long employeId, Long commandeId, Long commandeFournisseurId) {
    public static MouvementDto from(MouvementStock m) {
        return new MouvementDto(m.id(), m.ingredientId(), m.lotId(), m.type(), m.quantite(), m.motif(), m.dateMouvement(),
                m.employeId(), m.commandeId(), m.commandeFournisseurId());
    }
}
