package com.restaurant.stock.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** quantite signée : positive pour une entrée, négative pour une sortie. */
public record MouvementStock(long id, long ingredientId, Long lotId, TypeMouvementStock type, BigDecimal quantite, String motif,
                             LocalDateTime dateMouvement, Long employeId, Long commandeId, Long commandeFournisseurId) {}
