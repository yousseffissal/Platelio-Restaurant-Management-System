package com.restaurant.stock.dao;

import com.restaurant.stock.model.MouvementStock;
import com.restaurant.stock.model.TypeMouvementStock;
import java.time.LocalDate;
import java.util.List;

public interface MouvementRepository {
    long creer(MouvementStock m);
    long creer(MouvementStock m, Long ligneId, String categoriePerte);
    List<MouvementStock> chercher(Long ingredientId, TypeMouvementStock type, LocalDate debut, LocalDate fin);
}
