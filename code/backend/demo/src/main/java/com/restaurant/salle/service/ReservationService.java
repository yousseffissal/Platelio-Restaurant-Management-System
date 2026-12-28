package com.restaurant.salle.service;

import com.restaurant.client.service.ClientService;
import com.restaurant.core.Database;
import com.restaurant.core.exception.*;
import com.restaurant.salle.dao.*;
import com.restaurant.salle.dto.ReservationRequest;
import com.restaurant.salle.model.*;
import java.time.*;
import java.util.*;
import java.math.BigDecimal;

/** Applique les règles de réservation, de créneaux et d’accueil. */
public class ReservationService {
    private final ReservationRepository repo;
    private final TableRepository tables;
    private final ClientService clients;
    private final Database db;

    public ReservationService(ReservationRepository repo, TableRepository tables, ClientService clients, Database db) {
        this.repo = repo;
        this.tables = tables;
        this.clients = clients;
        this.db = db;
    }

    public void actualiser() {
        db.runInTransaction(() -> {
            SalleCycle.verrouiller(db);
            SalleCycle.expirer(db);
        });
    }

    public Reservation getById(long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Réservation introuvable"));
    }

    public List<Reservation> lister(LocalDate date, StatutReservation statut) {
        actualiser();
        return repo.lister(date, statut);
    }

    public List<Reservation> pourClient(long id) {
        actualiser();
        return repo.pourClient(id);
    }

    public com.restaurant.salle.dto.ReservationDto dto(Reservation r) {
        return com.restaurant.salle.dto.ReservationDto.from(r, r.tableId() == null ? null : numeroTable(r));
    }

    public int numeroTable(Reservation r) {
        return r.tableId() == null ? 0 : tables.findById(r.tableId()).orElseThrow().numero();
    }

    public Reservation parReference(String ref) {
        actualiser();
        return repo.parReference(ref).orElseThrow(() -> new NotFoundException("Réservation introuvable"));
    }

    private Reservation tarif(Reservation r, TableRestaurant t, BigDecimal prix) {
        return new Reservation(r.id(), r.clientId(), t.id(), r.dateHeure(), r.nombrePersonnes(), r.statut(),
                r.notes(), r.reference(), prix.multiply(BigDecimal.valueOf(r.nombrePersonnes())).add(t.supplementReservation()),
                r.arriveeAt(), r.departAt());
    }

    public Reservation creer(ReservationRequest r) {
        return creer(r, false);
    }

    public Reservation creer(ReservationRequest r, boolean enLigne) {
        return creer(r, enLigne, null);
    }

    public Reservation creer(ReservationRequest r, boolean enLigne, BigDecimal fraisAttendus) {
        r.validate();
        if (r.dateHeure().toLocalTime().isBefore(java.time.LocalTime.of(8, 0)) || r.dateHeure().toLocalTime().isAfter(java.time.LocalTime.of(22,
                0))) throw new ValidationException("Réservation de 08:00 à 22:00 (fermeture à minuit)");
        if (r.dateHeure().isBefore(LocalDateTime.now())) throw new ValidationException("La date doit être dans le futur");
        return db.inTransaction(() -> {
            BigDecimal prix = SalleCycle.verrouiller(db);
            SalleCycle.expirer(db);
            long clientId = r.clientId() != null ? clients.getById(r.clientId()).id() : clients.creer(r.nouveauClient()).id();
            Reservation res = new Reservation(0, clientId, r.tableId(), r.dateHeure(), r.nombrePersonnes(),
                    enLigne ? StatutReservation.CONFIRMEE : StatutReservation.EN_ATTENTE, r.notes());
            if (r.tableId() != null) res = tarif(res, verifierTable(r.tableId(), res, 0), prix);
            else if (enLigne) throw new ValidationException("Table obligatoire");
            if (fraisAttendus != null && fraisAttendus.compareTo(res.fraisReservation()) != 0) throw new BusinessException("Le tarif a changé. Actualisez les prix avant de confirmer.");
            return getById(repo.creer(res));
        });
    }

    public Reservation creerPersonnel(ReservationRequest r, BigDecimal fraisAttendus, long employeId) {
        if (r.nouveauClient() != null && (r.nouveauClient().telephone() == null || r.nouveauClient().telephone().isBlank())) throw new ValidationException("Téléphone obligatoire");
        if (fraisAttendus == null) throw new ValidationException("Confirmez les frais de réservation");
        return journaliser(employeId, "CREATION", () -> creer(r, true, fraisAttendus));
    }

    public Reservation actionPersonnel(long id, StatutReservation cible, long employeId) {
        actualiser();
        return journaliser(employeId, cible.name(), () -> changer(id, cible));
    }

    public Reservation attribuerPersonnel(long id, Long tableId, long employeId) {
        return journaliser(employeId, "TABLE", () -> attribuerTable(id, tableId));
    }

    private Reservation journaliser(long employeId, String action, java.util.function.Supplier<Reservation> operation) {
        return db.inTransaction(() -> {
            Reservation r = operation.get();
            new com.restaurant.personnel.service.JournalService(new com.restaurant.personnel.dao.JournalDao(db))
                .enregistrer(employeId, "RESERVATION_"+action, r.reference()+" | Réservation #"+r.id()+" | Table "+r.tableId()+" | "+r.statut());
            return r;
        });
    }

    public String nomClient(Reservation r) {
        var c = clients.getById(r.clientId());
        return c.prenom()+" "+c.nom();
    }

    public Reservation annulerClient(long id, long clientId) {
        if (getById(id).clientId() != clientId) throw new NotFoundException("Réservation introuvable");
        return annuler(id);
    }

    public Reservation confirmer(long id) {
        return changer(id, StatutReservation.CONFIRMEE);
    }

    public Reservation annuler(long id) {
        return changer(id, StatutReservation.ANNULEE);
    }

    public Reservation arriver(long id) {
        return changer(id, StatutReservation.ARRIVEE);
    }

    public Reservation honorer(long id) {
        return changer(id, StatutReservation.HONOREE);
    }

    public Reservation nonHonoree(long id) {
        return changer(id, StatutReservation.NON_HONOREE);
    }

    public Reservation terminer(long id) {
        return changer(id, StatutReservation.TERMINEE);
    }

    private Reservation changer(long id, StatutReservation cible) {
        actualiser();
        return db.inTransaction(() -> {
            BigDecimal prix = SalleCycle.verrouiller(db);
            Reservation r = getById(id);
            if (r.statut() == cible) return r;
            if (!r.statut().peutPasserA(cible)) throw new BusinessException("Transition interdite : "+r.statut()+" vers "+cible);
            LocalDateTime now = LocalDateTime.now();
            if (cible == StatutReservation.CONFIRMEE) {
                if (!now.isBefore(r.dateHeure().plusMinutes(15))) throw new BusinessException("Créneau expiré");
                if (r.tableId() == null) r = tarif(r, trouverTable(r), prix);
                else verifierTable(r.tableId(), r, r.id());
            }
            if (cible == StatutReservation.ARRIVEE) {
                if (r.tableId() == null) throw new BusinessException("Attribuez une table");
                if (now.isBefore(r.dateHeure().minusMinutes(15))) throw new BusinessException("Arrivée trop tôt");
                if (!now.isBefore(r.dateHeure().plusMinutes(15))) throw new BusinessException("Délai de présence dépassé");
                // L'accueil ne modifie pas la table, même si le client précédent est encore assis.
            }
            if (cible == StatutReservation.HONOREE) {
                if (r.statut() != StatutReservation.ARRIVEE) throw new BusinessException("Le caissier doit valider l’arrivée au préalable");
                if (r.tableId() == null) throw new BusinessException("Attribuez une table");
                if (now.isBefore(r.dateHeure())) throw new BusinessException("Le créneau n’a pas encore commencé");
                if (!now.isBefore(r.fin())) throw new BusinessException("Créneau terminé");
                TableRestaurant t = tables.lockById(r.tableId()).orElseThrow();
                if (!t.reservable()) throw new BusinessException("Table sans réservation");
                if (t.statut() == StatutTable.OCCUPEE || t.statut() == StatutTable.HORS_SERVICE || SalleCycle.commandesActives(db,
                        t.id())) throw new BusinessException("Table encore occupée ou indisponible");
                // Une visite précédente conserve son créneau intégral.
                LocalDateTime debut = r.dateHeure();
                boolean precedent = repo.actives(now, now.plusSeconds(1)).stream().anyMatch(x -> x.id() != id && Objects.equals(x.tableId(),
                        t.id()) && x.dateHeure().isBefore(debut));
                if (precedent) throw new BusinessException("Le créneau précédent n'est pas terminé");
                VisiteService.ouvrir(db, t.id(), r.id());
                tables.changerStatut(t.id(), StatutTable.OCCUPEE);
            }
            if (cible == StatutReservation.NON_HONOREE && now.isBefore(r.statut() == StatutReservation.ARRIVEE ? r.fin() : r.dateHeure()
                    .plusMinutes(15))) throw new BusinessException("Délai de présence non dépassé");
            if (cible == StatutReservation.TERMINEE) {
                if (r.tableId() == null) throw new BusinessException("Table obligatoire");
                tables.lockById(r.tableId()).orElseThrow();
                var visite = VisiteService.active(db, r.tableId());
                if (visite == null || !Objects.equals(visite.reservationId(), r.id())) throw new BusinessException("Visite de réservation introuvable");
                VisiteService.fermer(db, visite, r.fraisReservation());
            }
            Reservation maj = r.avecStatut(cible);
            repo.mettreAJour(maj);
            return maj;
        });
    }

    public Reservation attribuerTable(long id, Long tableId) {
        actualiser();
        return db.inTransaction(() -> {
            BigDecimal prix = SalleCycle.verrouiller(db);
            Reservation r = getById(id);
            if (r.statut() != StatutReservation.EN_ATTENTE) throw new BusinessException("Attribution possible avant confirmation uniquement");
            TableRestaurant t = tableId == null ? trouverTable(r) : verifierTable(tableId, r, id);
            Reservation maj = tarif(r, t, prix);
            repo.mettreAJour(maj);
            return maj;
        });
    }

    private TableRestaurant trouverTable(Reservation r) {
        for (var t: tables.findAll().stream().filter(t -> t.reservable() && t.peutAccueillir(r.nombrePersonnes())).sorted(Comparator.comparingInt(TableRestaurant::capacite))
                .toList()) {
            try {
                return verifierTable(t.id(), r, r.id());
            } catch (BusinessException e) {/* suivante */
            }
        }
        throw new BusinessException("Aucune table disponible sur ce créneau");
    }

    private TableRestaurant verifierTable(long tableId, Reservation r, long ignorer) {
        TableRestaurant t = tables.lockById(tableId).orElseThrow(() -> new NotFoundException("Table introuvable"));
        if (!SalleCycle.peutReserver(db, t) || !t.peutAccueillir(r.nombrePersonnes()) || !t.estDisponiblePour(r.dateHeure(),
                r.fin(), repo.actives(r.dateHeure(), r.fin()).stream().filter(x -> x.id() != ignorer).toList())) throw new BusinessException("Table indisponible sur ce créneau");
        return t;
    }
}
