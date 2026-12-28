package com.restaurant.salle.service;

import com.restaurant.core.Database;
import com.restaurant.core.exception.*;
import com.restaurant.salle.dao.*;
import com.restaurant.salle.dto.TableRequest;
import com.restaurant.salle.model.*;
import java.time.LocalDateTime;
import java.util.*;
import java.math.BigDecimal;

/** Gère le plan de salle, les disponibilités et les états des tables. */
public class TableService {
    private final TableRepository tables;
    private final ReservationRepository reservations;
    private final Database db;

    public TableService(TableRepository tables, ReservationRepository reservations, Database db) {
        this.tables = tables;
        this.reservations = reservations;
        this.db = db;
    }

    public TableRestaurant getById(long id) {
        return tables.findById(id).orElseThrow(() -> new NotFoundException("Table introuvable"));
    }

    public BigDecimal tarif() {
        return SalleCycle.tarif(db);
    }

    public void tarif(BigDecimal prix) {
        SalleCycle.modifierTarif(db, prix);
    }

    public void supplement(long id, BigDecimal prix) {
        SalleCycle.verifierPrix(prix);
        db.runInTransaction(() -> {
            SalleCycle.verrouiller(db);
            if (!getById(id).reservable()) throw new BusinessException("Table sans réservation");
            db.withConnection(c -> {
                try (var p = c.prepareStatement("UPDATE table_restaurant SET supplement_reservation=? WHERE id=?")) {
                    p.setBigDecimal(1, prix);
                    p.setLong(2, id);
                    p.executeUpdate();
                    return null;
                }
            });
        });
    }

    public List<TableRestaurant> lister() {
        return db.inTransaction(() -> {
            SalleCycle.verrouiller(db);
            SalleCycle.expirer(db);
            LocalDateTime now = LocalDateTime.now();
            var actives = reservations.actives(now, now.plusMinutes(15).plusSeconds(1));
            return tables.findAll().stream().map(t -> {
                if (t.statut() == StatutTable.HORS_SERVICE) return t;
                if (VisiteService.active(db, t.id()) != null || t.statut() == StatutTable.OCCUPEE || SalleCycle.commandesActives(db,
                        t.id())) return t.avecStatut(StatutTable.OCCUPEE);
                if (t.reservable() && actives.stream().anyMatch(r -> Objects.equals(r.tableId(), t.id()) && (r.statut() == StatutReservation.CONFIRMEE || r.statut() == StatutReservation.ARRIVEE))) return t.avecStatut(StatutTable.RESERVEE);
                return t.avecStatut(StatutTable.LIBRE);
            }).sorted(Comparator.comparingInt(TableRestaurant::numero)).toList();
        });
    }

    public List<com.restaurant.salle.dto.TableDto> listerDto(boolean avecVisites) {
        return db.inTransaction(() -> lister().stream().map(t -> {
            if (!avecVisites) return com.restaurant.salle.dto.TableDto.from(t);
            var v = VisiteService.active(db, t.id());
            BigDecimal frais = v != null && v.reservationId() != null ? reservations.findById(v.reservationId()).orElseThrow()
                    .fraisReservation(): BigDecimal.ZERO;
            var synthese = VisiteService.synthese(db, v, frais);
            boolean possible = t.reservable() ? t.statut() == StatutTable.OCCUPEE && synthese != null && synthese.commandePossible(): t.statut() == StatutTable.LIBRE && v == null;
            return com.restaurant.salle.dto.TableDto.from(t, synthese, possible);
        }).toList());
    }

    public TableRestaurant liberer(long tableId, long visiteId, long auteur) {
        return db.inTransaction(() -> {
            SalleCycle.verrouiller(db);
            SalleCycle.expirer(db);
            var t = tables.lockById(tableId).orElseThrow(() -> new NotFoundException("Table introuvable"));
            var v = VisiteService.active(db, tableId);
            if (v == null || v.id() != visiteId) throw new BusinessException("La visite a changé. Actualisez le plan de salle");
            if (v.reservationId() != null) {
                var r = reservations.findById(v.reservationId()).orElseThrow();
                var terminee = r.avecStatut(StatutReservation.TERMINEE);
                VisiteService.fermer(db, v, r.fraisReservation());
                reservations.mettreAJour(terminee);
            } else VisiteService.fermer(db, v, BigDecimal.ZERO);
            new com.restaurant.personnel.service.JournalService(new com.restaurant.personnel.dao.JournalDao(db)).enregistrer(auteur,
                    "TABLE_DEPART", "Table "+t.numero()+" | Visite #"+v.id());
            return lister().stream().filter(x -> x.id() == tableId).findFirst().orElseThrow();
        });
    }

    public TableRestaurant creer(TableRequest r) {
        r.validate();
        return db.inTransaction(() -> {
            SalleCycle.verrouiller(db);
            return getById(tables.creer(r));
        });
    }

    public TableRestaurant changerType(long id, TypeUtilisationTable type) {
        if (type == null) throw new ValidationException("Type d’utilisation obligatoire");
        return db.inTransaction(() -> {
            SalleCycle.verrouiller(db);
            SalleCycle.expirer(db);
            var t = tables.lockById(id).orElseThrow(() -> new NotFoundException("Table introuvable"));
            if (t.typeUtilisation() == type) return t;
            if (t.statut() == StatutTable.OCCUPEE || t.statut() == StatutTable.RESERVEE || SalleCycle.reservationsActives(db,
                    id) || SalleCycle.commandesActives(db, id)) throw new BusinessException("Impossible de changer le type : table occupée, réservation ou commande active");
            tables.changerType(id, type);
            return getById(id);
        });
    }

    public TableRestaurant changerStatut(long id, StatutTable statut) {
        return db.inTransaction(() -> {
            SalleCycle.verrouiller(db);
            SalleCycle.expirer(db);
            TableRestaurant t = tables.lockById(id).orElseThrow(() -> new NotFoundException("Table introuvable"));
            if (statut != StatutTable.LIBRE && statut != StatutTable.HORS_SERVICE) throw new BusinessException("L’occupation est automatique");
            if (VisiteService.active(db, id) != null || t.statut() == StatutTable.OCCUPEE) throw new BusinessException("Confirmez le départ de la visite");
            if (statut == t.statut()) return t;
            if (statut == StatutTable.RESERVEE) throw new BusinessException("Le statut réservé est automatique");
            if (SalleCycle.existe(db, "SELECT id FROM reservation WHERE table_id=? AND statut='HONOREE'",
                    id) || SalleCycle.commandesActives(db, id)) throw new BusinessException("Terminez la visite et encaissez avant de changer le statut");
            if (statut == StatutTable.OCCUPEE && (t.reservable() || SalleCycle.reservationsActives(db, id))) throw new BusinessException("Enregistrez l’arrivée depuis les réservations");
            if (statut == StatutTable.HORS_SERVICE && SalleCycle.existe(db, "SELECT id FROM reservation WHERE table_id=? AND statut IN ('CONFIRMEE','EN_ATTENTE','ARRIVEE')",
                    id)) throw new BusinessException("Déplacez ou annulez les réservations avant la mise hors service");
            tables.changerStatut(id, statut);
            return getById(id);
        });
    }

    public boolean estDisponiblePour(long tableId, LocalDateTime debut, LocalDateTime fin) {
        var t = getById(tableId);
        return SalleCycle.peutReserver(db, t) && t.estDisponiblePour(debut, fin, reservations.actives(debut,
                fin));
    }

    public List<TableRestaurant> catalogue(int personnes) {
        return tables.findAll().stream().filter(t -> t.reservable() && t.statut() != StatutTable.HORS_SERVICE && t.peutAccueillir(personnes))
                .sorted(Comparator.comparingInt(TableRestaurant::numero)).toList();
    }

    public List<String> creneaux(long id, java.time.LocalDate date, int personnes) {
        return db.inTransaction(() -> {
            SalleCycle.verrouiller(db);
            SalleCycle.expirer(db);
            var t = getById(id);
            var now = LocalDateTime.now();
            var actives = reservations.actives(date.atStartOfDay(), date.plusDays(1).atStartOfDay().plusHours(2));
            var slots = new java.util.ArrayList<String>();
            if (SalleCycle.peutReserver(db, t) && t.peutAccueillir(personnes)) for (int i = 16;i <= 44;i++) {
                var debut = date.atStartOfDay().plusMinutes(i*30L);
                if (debut.isAfter(now) && t.estDisponiblePour(debut, debut.plusHours(2), actives)) slots.add(debut.toLocalTime()
                        .toString());
            }
            return slots;
        });
    }

    public List<TableRestaurant> disponibles(LocalDateTime debut, LocalDateTime fin, int personnes) {
        if (personnes <= 0 || !fin.isAfter(debut) || debut.toLocalTime().isBefore(java.time.LocalTime.of(8,
                0)) || fin.isAfter(debut.toLocalDate().plusDays(1).atStartOfDay())) throw new ValidationException("Créneau ou nombre de personnes invalide");
        return db.inTransaction(() -> {
            SalleCycle.verrouiller(db);
            SalleCycle.expirer(db);
            var actives = reservations.actives(debut, fin);
            return tables.findAll().stream().filter(t -> SalleCycle.peutReserver(db, t) && t.peutAccueillir(personnes) && t.estDisponiblePour(debut,
                    fin, actives)).sorted(Comparator.comparingInt(TableRestaurant::numero)).toList();
        });
    }
}
