package com.restaurant.salle.dto;

import com.restaurant.salle.model.StatutTable;
import com.restaurant.salle.model.TableRestaurant;

public record TableDto(long id, int numero, int capacite, String localisation, StatutTable statut) {
    public static TableDto from(TableRestaurant t) { return new TableDto(t.id(), t.numero(), t.capacite(), t.localisation(), t.statut()); }
}
