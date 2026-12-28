package com.restaurant.catalogue.dto;

import java.math.BigDecimal;

public record StatistiquesEvaluation(BigDecimal noteMoyenne, long nombreEvaluations) {
    public static final StatistiquesEvaluation VIDE =
            new StatistiquesEvaluation(BigDecimal.ZERO, 0);
}
