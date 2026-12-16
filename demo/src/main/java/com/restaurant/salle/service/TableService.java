package com.restaurant.salle.service;

import com.restaurant.core.Database;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.salle.dao.ReservationRepository;
import com.restaurant.salle.dao.TableRepository;
import com.restaurant.salle.dto.TableRequest;
import com.restaurant.salle.model.StatutTable;
import com.restaurant.salle.model.TableRestaurant;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

public class TableService {
    private final TableRepository tables;
    private final ReservationRepository reservations;
    private final Database db;
    public TableService(TableRepository tables, ReservationRepository reservations, Database db) {
        this.tables = tables; this.reservations = reservations; this.db = db;
    }
    public TableRestaurant getById(long id) { return tables.findById(id).orElseThrow(() -> new NotFoundException("Table introuvable")); }
    public List<TableRestaurant> lister() {
        return tables.findAll().stream().sorted(Comparator.comparingInt(TableRestaurant::numero)).toList();
    }
    public TableRestaurant creer(TableRequest r) { return db.inTransaction(() -> getById(tables.creer(r))); }
    public TableRestaurant changerStatut(long id, StatutTable statut) {
        return db.inTransaction(() -> { getById(id); tables.changerStatut(id, statut); return getById(id); });
    }
    /** Contrat utilisé par le module commande. */
    public boolean estDisponiblePour(long tableId, LocalDateTime debut, LocalDateTime fin) {
        return getById(tableId).estDisponiblePour(debut, fin, reservations.actives(debut, fin));
    }
    public List<TableRestaurant> disponibles(LocalDateTime debut, LocalDateTime fin, int personnes) {
        if (personnes <= 0) throw new ValidationException("Nombre de personnes invalide");
        var actives = reservations.actives(debut, fin);
        return lister().stream().filter(t -> t.peutAccueillir(personnes) && t.estDisponiblePour(debut, fin, actives)).toList();
    }
}
