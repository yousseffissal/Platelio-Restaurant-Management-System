package com.restaurant.salle.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.salle.dto.ReservationDto;
import com.restaurant.salle.dto.ReservationRequest;
import com.restaurant.salle.dto.TableAttributionRequest;
import com.restaurant.salle.model.StatutReservation;
import com.restaurant.salle.service.ReservationService;
import java.util.Set;

public class ReservationHandler {
    public ReservationHandler(Router r, ReservationService service) {
        Set<Role> lecture = Set.of(Role.SERVEUR, Role.CAISSIER, Role.CUISINIER, Role.RESPONSABLE);
        Set<Role> gestion = Set.of(Role.SERVEUR, Role.RESPONSABLE);
        r.get("/api/reservations", lecture, c -> {
            String s = c.queryParam("statut");
            StatutReservation statut = null;
            try { if (s != null) statut = StatutReservation.valueOf(s); }
            catch (IllegalArgumentException e) { throw new ValidationException("Statut inconnu"); }
            c.json(service.lister(Params.dateOuNull(c, "date"), statut).stream().map(ReservationDto::from).toList());
        });
        r.post("/api/reservations", gestion, c -> {
            ReservationRequest q = c.body(ReservationRequest.class);
            q.validate();
            c.status(201).json(ReservationDto.from(service.creer(q)));
        });
        r.patch("/api/reservations/{id}/confirmer", gestion, c -> c.json(ReservationDto.from(service.confirmer(c.pathLong("id")))));
        r.patch("/api/reservations/{id}/annuler", gestion, c -> c.json(ReservationDto.from(service.annuler(c.pathLong("id")))));
        r.patch("/api/reservations/{id}/honorer", gestion, c -> c.json(ReservationDto.from(service.honorer(c.pathLong("id")))));
        r.patch("/api/reservations/{id}/non-honoree", gestion, c -> c.json(ReservationDto.from(service.nonHonoree(c.pathLong("id")))));
        r.patch("/api/reservations/{id}/table", gestion, c -> c.json(ReservationDto.from(
                service.attribuerTable(c.pathLong("id"), c.body(TableAttributionRequest.class).tableId()))));
    }
}
