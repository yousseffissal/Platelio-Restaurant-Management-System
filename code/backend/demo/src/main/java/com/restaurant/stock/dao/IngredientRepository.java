package com.restaurant.stock.dao;

import com.restaurant.stock.dto.IngredientRequest;
import com.restaurant.stock.model.Ingredient;
import java.util.List;
import java.util.Optional;

public interface IngredientRepository {
    Optional<Ingredient> findById(Long id);
    List<Ingredient> findAll();
    List<Ingredient> sousSeuil();
    long creer(IngredientRequest r);
    void modifier(long id, IngredientRequest r);
}
