package com.restaurant.stock.dao;

import com.restaurant.stock.model.LotIngredient;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface LotRepository {
    Optional<LotIngredient> findById(Long id);
    Optional<LotIngredient> lockById(long id);
    List<LotIngredient> lister(Long ingredientId);
    /** Lots avec du stock, péremption la plus proche d'abord, verrouillés pour la transaction. */
    List<LotIngredient> consommables(long ingredientId, boolean inclurePerimes);
    List<LotIngredient> procheOuPerimes(LocalDate limite);
    long creer(LotIngredient lot);
    void changerQuantite(long id, BigDecimal quantiteRestante);
}
