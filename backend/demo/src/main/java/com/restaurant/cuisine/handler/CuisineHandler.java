package com.restaurant.cuisine.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.cuisine.dto.IncidentCuisineRequest;
import com.restaurant.cuisine.dto.PosteCuisineRequest;
import com.restaurant.cuisine.service.CuisineService;
import java.util.Set;

public class CuisineHandler {
    record Resolution(Boolean resolu) {}

    public CuisineHandler(Router r, CuisineService service) {
        Set<Role> equipeCuisine = Set.of(Role.RESPONSABLE, Role.CUISINIER);

        Set<Role> lecturePostes = Set.of(Role.RESPONSABLE, Role.SERVEUR, Role.CAISSIER, Role.CUISINIER);

        // Postes de cuisine
        r.get("/api/cuisine/postes", lecturePostes, c -> c.json(service.listerPostes()));
        r.post("/api/cuisine/postes", Role.RESPONSABLE, c -> {
            PosteCuisineRequest req = c.body(PosteCuisineRequest.class);
            req.validate();
            c.status(201).json(service.creerPoste(req));
        });
        r.put("/api/cuisine/postes/{id}", Role.RESPONSABLE, c -> {
            PosteCuisineRequest req = c.body(PosteCuisineRequest.class);
            req.validate();
            c.json(service.modifierPoste(c.pathLong("id"), req));
        });
        r.delete("/api/cuisine/postes/{id}", Role.RESPONSABLE, c ->
                service.supprimerPoste(c.pathLong("id")));

        // Incidents cuisine
        r.get("/api/cuisine/incidents", equipeCuisine, c -> {
            Boolean resolu = parseBoolean(c.queryParam("resolu"));
            int page = parseInt(c.queryParam("page"), 1, 1, 100000, "page");
            int taille = parseInt(c.queryParam("taille"), 20, 1, 100, "taille");
            c.json(service.listerIncidents(resolu, page, taille));
        });
        r.post("/api/cuisine/incidents", equipeCuisine, c -> {
            IncidentCuisineRequest req = c.body(IncidentCuisineRequest.class);
            req.validate();
            c.status(201).json(service.signalerIncident(req, c.currentUser().id()));
        });
        r.patch("/api/cuisine/incidents/{id}/resolution", Set.of(Role.RESPONSABLE), c -> {
            Resolution body = c.body(Resolution.class);
            if (body.resolu() == null) {
                throw new ValidationException("Champ resolu obligatoire");
            }
            c.json(service.resoudreIncident(c.pathLong("id"), body.resolu()));
        });
    }

    private static Boolean parseBoolean(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        if ("true".equalsIgnoreCase(raw.trim())) {
            return Boolean.TRUE;
        }
        if ("false".equalsIgnoreCase(raw.trim())) {
            return Boolean.FALSE;
        }
        throw new ValidationException("Paramètre invalide : resolu");
    }

    private static int parseInt(String raw, int defaut, int min, int max, String champ) {
        if (raw == null || raw.isBlank()) {
            return defaut;
        }
        try {
            return Math.max(min, Math.min(Integer.parseInt(raw.trim()), max));
        } catch (NumberFormatException e) {
            throw new ValidationException("Paramètre invalide : " + champ);
        }
    }
}
