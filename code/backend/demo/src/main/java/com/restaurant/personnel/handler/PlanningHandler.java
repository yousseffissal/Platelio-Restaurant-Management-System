package com.restaurant.personnel.handler;

import com.restaurant.core.Context;
import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.personnel.model.AffectationHoraire;
import com.restaurant.personnel.service.PlanningService;

import java.io.IOException;
import java.time.DayOfWeek;
import java.time.LocalDate;

public class PlanningHandler {

    public PlanningHandler(
            Router r,
            PlanningService service) {

        Role resp = Role.RESPONSABLE;

        // Afficher le planning

        r.get("/api/planning", resp, c ->
            lister(
                c,
                service,
                Params.nombre(c, "employeId")
            )
        );

        // Afficher son propre planning

        r.get("/api/planning/mon-planning", Role.TOUS, c ->
            lister(
                c,
                service,
                c.currentUser().id()
            )
        );

        // Créer une affectation

        r.post("/api/planning", resp, c -> {

            AffectationHoraire req =
                c.body(AffectationHoraire.class);

            c.status(201).json(
                service.enregistrer(
                    0,
                    req,
                    c.currentUser().id()
                )
            );
        });

        // Modifier une affectation

        r.put("/api/planning/{id}", resp, c -> {

            long id = c.pathLong("id");

            if (id <= 0) {
                throw new ValidationException(
                    "Identifiant invalide"
                );
            }

            AffectationHoraire req =
                c.body(AffectationHoraire.class);

            c.json(service.enregistrer(
                id,
                req,
                c.currentUser().id()
            ));
        });

        // Supprimer une affectation

        r.delete("/api/planning/{id}", resp, c -> {

            service.supprimer(
                c.pathLong("id"),
                c.currentUser().id()
            );

            c.noContent();
        });
    }

    private static void lister(
            Context c,
            PlanningService s,
            Long employeId) throws IOException {

        LocalDate debut = Params.date(
            c,
            "debut",
            LocalDate.now().with(DayOfWeek.MONDAY)
        );

        c.json(s.periode(
            debut,
            Params.date(c, "fin", debut.plusDays(6)),
            employeId
        ));
    }
}
