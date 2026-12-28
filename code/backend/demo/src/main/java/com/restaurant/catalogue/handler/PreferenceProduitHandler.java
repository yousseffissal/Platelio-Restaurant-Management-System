package com.restaurant.catalogue.handler;

import com.restaurant.catalogue.dto.EvaluationRequest;
import com.restaurant.catalogue.service.PreferenceProduitService;
import com.restaurant.core.Role;
import com.restaurant.core.Router;

public class PreferenceProduitHandler {
    public PreferenceProduitHandler(Router r, PreferenceProduitService service) {
        // Le client est toujours identifié par son JWT, jamais par un ID fourni dans le body.
        r.get("/api/client/favoris", Role.CLIENT,
                c -> c.noStore().json(service.favoris(c.currentUser().id())));
        r.put("/api/client/favoris/{produitId}", Role.CLIENT,
                c -> c.noStore().json(service.ajouterFavori(c.currentUser().id(), c.pathLong("produitId"))));
        r.delete("/api/client/favoris/{produitId}", Role.CLIENT, c -> {
            service.retirerFavori(c.currentUser().id(), c.pathLong("produitId"));
            c.noStore().noContent();
        });

        r.get("/api/client/evaluations", Role.CLIENT,
                c -> c.noStore().json(service.notes(c.currentUser().id())));
        r.put("/api/client/evaluations/{produitId}", Role.CLIENT,
                c -> c.noStore().json(service.noter(c.currentUser().id(), c.pathLong("produitId"),
                        c.body(EvaluationRequest.class))));
        r.delete("/api/client/evaluations/{produitId}", Role.CLIENT,
                c -> c.noStore().json(service.retirerNote(c.currentUser().id(), c.pathLong("produitId"))));
    }
}
