package com.restaurant.personnel.handler;

import com.restaurant.core.Context;
import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.personnel.model.AffectationHoraire;
import com.restaurant.personnel.service.PlanningService;
import java.io.IOException;
import java.time.DayOfWeek;
import java.time.LocalDate;

public class PlanningHandler {
    public PlanningHandler(Router r, PlanningService service) {
        Role resp = Role.RESPONSABLE;
        r.get("/api/planning", resp, c -> lister(c, service, Params.nombre(c, "employeId")));
        r.get("/api/planning/mon-planning", Role.TOUS, c -> lister(c, service, c.currentUser().id()));
        r.post("/api/planning", resp, c -> c.status(201).json(service.enregistrer(0, c.body(AffectationHoraire.class))));
        r.put("/api/planning/{id}", resp, c -> c.json(service.enregistrer(c.pathLong("id"), c.body(AffectationHoraire.class))));
        r.delete("/api/planning/{id}", resp, c -> service.supprimer(c.pathLong("id")));
    }
    private static void lister(Context c, PlanningService s, Long employeId) throws IOException {
        LocalDate debut = Params.date(c, "debut", LocalDate.now().with(DayOfWeek.MONDAY));
        c.json(s.periode(debut, Params.date(c, "fin", debut.plusDays(6)), employeId));
    }
}
