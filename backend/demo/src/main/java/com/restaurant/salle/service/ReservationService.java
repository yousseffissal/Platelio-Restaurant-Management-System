package com.restaurant.salle.service;

import com.restaurant.client.service.ClientService;
import com.restaurant.core.Database;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.salle.dao.ReservationRepository;
import com.restaurant.salle.dao.TableRepository;
import com.restaurant.salle.dto.ReservationRequest;
import com.restaurant.salle.model.Reservation;
import com.restaurant.salle.model.StatutReservation;
import com.restaurant.salle.model.TableRestaurant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

public class ReservationService {
    private final ReservationRepository repo;
    private final TableRepository tables;
    private final ClientService clients;
    private final Database db;
    public ReservationService(ReservationRepository repo, TableRepository tables, ClientService clients, Database db) {
        this.repo = repo; this.tables = tables; this.clients = clients; this.db = db;
    }
    public Reservation getById(long id) { return repo.findById(id).orElseThrow(() -> new NotFoundException("Réservation introuvable")); }
    public List<Reservation> lister(LocalDate date, StatutReservation statut) { return repo.lister(date, statut); }

    public Reservation creer(ReservationRequest r) {
        if (r.dateHeure().isBefore(LocalDateTime.now())) throw new ValidationException("La date doit être dans le futur");
        return db.inTransaction(() -> {
            long clientId;
            if (r.clientId() != null) {
                clientId = clients.getById(r.clientId()).id();
                if (r.tableId() != null) verifierTable(r.tableId(), r.nombrePersonnes(), r.dateHeure(), 0);
            } else {
                if (r.tableId() != null) verifierTable(r.tableId(), r.nombrePersonnes(), r.dateHeure(), 0);
                clientId = clients.creer(r.nouveauClient()).id();
            }
            long id = repo.creer(new Reservation(0, clientId, r.tableId(), r.dateHeure(), r.nombrePersonnes(), StatutReservation.EN_ATTENTE, r.notes()));
            return getById(id);
        });
    }
    public Reservation confirmer(long id) { return changer(id, StatutReservation.CONFIRMEE); }
    public Reservation annuler(long id) { return changer(id, StatutReservation.ANNULEE); }
    public Reservation honorer(long id) { return changer(id, StatutReservation.HONOREE); }
    public Reservation nonHonoree(long id) { return changer(id, StatutReservation.NON_HONOREE); }

    private Reservation changer(long id, StatutReservation cible) {
        return db.inTransaction(() -> {
            Reservation r = getById(id).avecStatut(cible);
            repo.mettreAJour(r);
            return r;
        });
    }
    /** tableId null : attribution automatique (plus petite table disponible). */
    public Reservation attribuerTable(long id, Long tableId) {
        return db.inTransaction(() -> {
            Reservation r = getById(id);
            long choisie = tableId != null ? tableId : trouverTable(r);
            if (tableId != null) verifierTable(choisie, r.nombrePersonnes(), r.dateHeure(), r.id());
            Reservation maj = r.avecTable(choisie);
            repo.mettreAJour(maj);
            return maj;
        });
    }
    private long trouverTable(Reservation r) {
        var candidates = tables.findAll().stream().filter(t -> t.peutAccueillir(r.nombrePersonnes()))
                .sorted(Comparator.comparingInt(TableRestaurant::capacite)).toList();
        for (TableRestaurant t : candidates) {
            try { verifierTable(t.id(), r.nombrePersonnes(), r.dateHeure(), r.id()); return t.id(); }
            catch (BusinessException e) { /* table suivante */ }
        }
        throw new BusinessException("Aucune table disponible sur ce créneau");
    }
    /** Verrouille la table : deux réservations simultanées ne peuvent pas la prendre toutes les deux. */
    private void verifierTable(long tableId, int personnes, LocalDateTime debut, long ignorer) {
        TableRestaurant t = tables.lockById(tableId).orElseThrow(() -> new NotFoundException("Table introuvable"));
        if (!t.peutAccueillir(personnes)) throw new BusinessException("Capacité de la table insuffisante");
        LocalDateTime fin = debut.plus(Reservation.DUREE);
        var autres = repo.actives(debut, fin).stream().filter(x -> x.id() != ignorer).toList();
        if (!t.estDisponiblePour(debut, fin, autres)) throw new BusinessException("Table indisponible sur ce créneau");
    }
}
