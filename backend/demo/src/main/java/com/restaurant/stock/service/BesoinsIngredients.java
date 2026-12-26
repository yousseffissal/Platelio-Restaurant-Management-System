package com.restaurant.stock.service;

import java.math.BigDecimal;
import java.util.Map;

/** Ingrédients nécessaires (id -> quantité), triés par id pour verrouiller toujours dans le même ordre. */
public interface BesoinsIngredients {
    Map<Long, BigDecimal> besoinsPourCommande(long commandeId);
    Map<Long, BigDecimal> besoinsPourLigne(long ligneId);
    Map<Long, BigDecimal> besoinsPourProduit(long produitId);
}

