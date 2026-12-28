package com.restaurant.salle.dao;

import com.restaurant.salle.dto.TableRequest;
import com.restaurant.salle.model.StatutTable;
import com.restaurant.salle.model.TypeUtilisationTable;
import com.restaurant.salle.model.TableRestaurant;
import java.util.List;
import java.util.Optional;

public interface TableRepository {
    Optional<TableRestaurant> findById(Long id);
    Optional<TableRestaurant> lockById(long id);
    List<TableRestaurant> findAll();
    long creer(TableRequest r);
    void changerType(long id, TypeUtilisationTable type);
    void changerStatut(long id, StatutTable statut);
}
