package com.restaurant.catalogue.dto;

import java.math.BigDecimal;

// Lors d'une suppression, note = 0 signifie qu'il n'existe plus de note personnelle.
public record EvaluationClientDto(
        long produitId,
        int note,
        BigDecimal noteMoyenne,
        long nombreEvaluations
) {
    public static EvaluationClientDto from(long produitId, int note, StatistiquesEvaluation stats) {
        return new EvaluationClientDto(produitId, note, stats.noteMoyenne(), stats.nombreEvaluations());
    }
}
