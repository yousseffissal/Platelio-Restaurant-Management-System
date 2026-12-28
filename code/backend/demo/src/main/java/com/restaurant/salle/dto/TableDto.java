package com.restaurant.salle.dto;

import com.restaurant.salle.model.StatutTable;
import com.restaurant.salle.model.TypeUtilisationTable;
import com.restaurant.salle.model.TableRestaurant;

public record TableDto(long id, int numero, int capacite, String localisation, StatutTable statut, java.math.BigDecimal supplementReservation,
        TypeUtilisationTable typeUtilisation, boolean commandePossible, com.restaurant.salle.service.VisiteService.Synthese visite) {
    public static TableDto from(TableRestaurant t) {
        return new TableDto(t.id(), t.numero(), t.capacite(), t.localisation(), t.statut(), t.reservable() ? t.supplementReservation() : java.math.BigDecimal.ZERO,
                t.typeUtilisation(), false, null);
    }

    public static TableDto from(TableRestaurant t, com.restaurant.salle.service.VisiteService.Synthese v,
            boolean possible) {
        return new TableDto(t.id(), t.numero(), t.capacite(), t.localisation(), t.statut(), t.reservable() ? t.supplementReservation() : java.math.BigDecimal.ZERO,
                t.typeUtilisation(), possible, v);
    }
}
