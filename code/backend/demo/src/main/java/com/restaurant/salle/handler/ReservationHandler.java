package com.restaurant.salle.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.salle.dto.ReservationRequest;
import com.restaurant.salle.dto.TableAttributionRequest;
import com.restaurant.salle.model.StatutReservation;
import com.restaurant.salle.service.ReservationService;
import java.util.Set;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import com.restaurant.client.dto.ClientRequest;

/** Expose les routes du cycle de réservation selon le rôle autorisé. */
public class ReservationHandler {
    record Creation(Long clientId, ClientRequest nouveauClient, Long tableId, LocalDateTime dateHeure,
                    int nombrePersonnes, String notes, BigDecimal fraisAttendus) {}

    public ReservationHandler(Router r, ReservationService service) {
        Set<Role> lecture = Set.of(Role.SERVEUR, Role.CAISSIER, Role.RESPONSABLE);
        Set<Role> caisse = Set.of(Role.CAISSIER, Role.RESPONSABLE);
        Set<Role> salle = Set.of(Role.SERVEUR, Role.RESPONSABLE);

        r.get("/api/reservations/{id}/pdf", caisse, c -> {
            service.actualiser();
            var res = service.getById(c.pathLong("id"));
            if (res.statut() != StatutReservation.ARRIVEE && res.statut() != StatutReservation.HONOREE && res.statut() != StatutReservation.TERMINEE)
                throw new com.restaurant.core.exception.BusinessException("Validez l’arrivée avant de remettre le bon");
            c.noStore().binary(ReservationPdf.creer(res, service.numeroTable(res), service.nomClient(res)),
                    "application/pdf");
        });
        r.get("/api/reservations/reference", lecture, c -> c.noStore().json(service.dto(service.parReference(c.queryParam("ref")))));
        // Historique des anciens comptes conservé en lecture; aucune création/annulation depuis le portail.
        r.get("/api/client/reservations", Role.CLIENT, c -> c.noStore().json(service.pourClient(c.currentUser().id()).stream()
                .map(service::dto).toList()));
        r.get("/api/reservations", lecture, c -> {
            String s = c.queryParam("statut");
            StatutReservation statut = null;
            try {
                if (s != null) statut = StatutReservation.valueOf(s);
            }
            catch (IllegalArgumentException e) {
                throw new ValidationException("Statut inconnu");
            }
            c.noStore().json(service.lister(Params.dateOuNull(c, "date"), statut).stream().map(service::dto).toList());
        });
        r.post("/api/reservations", caisse, c -> {
            Creation q = c.body(Creation.class);
            var req = new ReservationRequest(q.clientId(), q.nouveauClient(), q.tableId(), q.dateHeure(),
                    q.nombrePersonnes(), q.notes());
            c.status(201).json(service.dto(service.creerPersonnel(req, q.fraisAttendus(), c.currentUser().id())));
        });
        r.patch("/api/reservations/{id}/confirmer", caisse, c -> c.json(service.dto(service.actionPersonnel(c.pathLong("id"),
                StatutReservation.CONFIRMEE, c.currentUser().id()))));
        r.patch("/api/reservations/{id}/annuler", caisse, c -> c.json(service.dto(service.actionPersonnel(c.pathLong("id"),
                StatutReservation.ANNULEE, c.currentUser().id()))));
        r.patch("/api/reservations/{id}/arriver", caisse, c -> c.json(service.dto(service.actionPersonnel(c.pathLong("id"),
                StatutReservation.ARRIVEE, c.currentUser().id()))));
        r.patch("/api/reservations/{id}/honorer", salle, c -> c.json(service.dto(service.actionPersonnel(c.pathLong("id"),
                StatutReservation.HONOREE, c.currentUser().id()))));
        r.patch("/api/reservations/{id}/non-honoree", caisse, c -> c.json(service.dto(service.actionPersonnel(c.pathLong("id"),
                StatutReservation.NON_HONOREE, c.currentUser().id()))));
        r.patch("/api/reservations/{id}/terminer", salle, c -> c.json(service.dto(service.actionPersonnel(c.pathLong("id"),
                StatutReservation.TERMINEE, c.currentUser().id()))));
        r.patch("/api/reservations/{id}/table", caisse, c -> c.json(service.dto(service.attribuerPersonnel(c.pathLong("id"),
                c.body(TableAttributionRequest.class).tableId(), c.currentUser().id()))));
    }
}
