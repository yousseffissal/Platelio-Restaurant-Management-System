package com.restaurant.fournisseur.dto;

import java.math.BigDecimal;

public record LigneRequest(long ingredientId, BigDecimal quantite, BigDecimal prixUnitaire) {}
