package com.restaurant.stock.dto;

import com.restaurant.stock.model.LotIngredient;
import java.math.BigDecimal;
import java.time.LocalDate;

public record LotDto(long id, long ingredientId, String numeroLot, BigDecimal quantiteInitiale, BigDecimal quantiteRestante,
        LocalDate dateReception, LocalDate datePeremption, Long fournisseurId, BigDecimal prixUnitaireAchat,
        boolean perime) {
    public static LotDto from(LotIngredient l) {
        return new LotDto(l.id(), l.ingredientId(), l.numeroLot(), l.quantiteInitiale(), l.quantiteRestante(),
                l.dateReception(),
                l.datePeremption(), l.fournisseurId(), l.prixUnitaireAchat(), l.estPerime(LocalDate.now()));
    }
}
