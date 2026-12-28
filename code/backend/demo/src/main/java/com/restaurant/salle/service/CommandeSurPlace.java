package com.restaurant.salle.service;

import com.restaurant.commande.dto.CommandeRequest;
import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.core.Database;
import com.restaurant.core.exception.*;
import com.restaurant.salle.dao.*;
import com.restaurant.salle.model.*;
import java.math.BigDecimal;
import java.util.Objects;

public final class CommandeSurPlace {
    public record Liaison(CommandeRequest request, BigDecimal frais, Long visiteId) {}

    public static Liaison preparer(Database db, CommandeRequest r) {
        if (r.modeConsommation() != ModeConsommation.SUR_PLACE) {
            if (r.reservationId() != null || r.tableId() != null) throw new ValidationException("La table et la réservation sont réservées aux commandes sur place");
            return new Liaison(r, BigDecimal.ZERO, null);
        }
        SalleCycle.verrouiller(db);
        SalleCycle.expirer(db);
        if (r.tableId() == null) throw new ValidationException("Table obligatoire");
        var tables = new TableDao(db);
        var reservations = new ReservationDao(db);
        var table = tables.lockById(r.tableId()).orElseThrow(() -> new NotFoundException("Table introuvable"));
        if (table.statut() == StatutTable.HORS_SERVICE) throw new BusinessException("Table hors service");
        var visite = VisiteService.active(db, table.id());
        var reservation = reservations.visite(table.id()).orElse(null);
        if (reservation != null) {
            if (!table.reservable() || table.statut() != StatutTable.OCCUPEE || visite == null || !Objects.equals(visite.reservationId(),
                    reservation.id())) throw new BusinessException("Visite de réservation indisponible");
            if (!Objects.equals(r.reservationId(), reservation.id()) || r.clientId() != null && !Objects.equals(r.clientId(),
                    reservation.clientId())) throw new BusinessException("Sélectionnez la réservation installée");
            if (VisiteService.commandeExistante(db, visite.id())) throw new BusinessException("Une commande existe déjà pour cette visite");
            return new Liaison(new CommandeRequest(r.modeConsommation(), r.fraisLivraison(), r.estimationPreparationMin(),
                    reservation.clientId(), table.id(), reservation.id(), r.lignes()), reservation.fraisReservation(),
                    visite.id());
        }
        if (r.reservationId() != null || table.reservable() || SalleCycle.reservationsActives(db, table.id())) throw new BusinessException("Table dédiée aux réservations : installez d’abord le client");
        if (table.statut() != StatutTable.LIBRE || visite != null || SalleCycle.commandesActives(db, table.id())) throw new BusinessException("Table occupée : suivez la visite en cours et confirmez le départ avant une nouvelle commande");
        long id = VisiteService.ouvrir(db, table.id(), null);
        tables.changerStatut(table.id(), StatutTable.OCCUPEE);
        return new Liaison(r, BigDecimal.ZERO, id);
    }
}
