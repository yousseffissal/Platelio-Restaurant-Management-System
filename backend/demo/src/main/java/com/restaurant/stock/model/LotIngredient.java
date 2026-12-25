package com.restaurant.stock.model;

import java.math.BigDecimal;
import java.time.LocalDate;

public record LotIngredient(long id, long ingredientId, String numeroLot, BigDecimal quantiteInitiale, BigDecimal quantiteRestante,
                            LocalDate dateReception, LocalDate datePeremption, Long fournisseurId, BigDecimal prixUnitaireAchat) {
    public boolean estPerime(LocalDate ref) { return datePeremption != null && datePeremption.isBefore(ref); }
    public boolean estProchePeremption(LocalDate ref, int jours) {
        return datePeremption != null && !estPerime(ref) && !datePeremption.isAfter(ref.plusDays(jours));
    }
}
