package com.restaurant.facturation.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.facturation.service.PromotionGlobaleService;

public class PromotionGlobaleHandler {
    public PromotionGlobaleHandler(Router r, PromotionGlobaleService service) {
        r.delete("/api/promotions/globales/{id}", Role.RESPONSABLE, c -> {
            service.supprimer(c.pathLong("id"), c.currentUser().id());
            c.noContent();
        });
        r.get("/api/promotions/globales", Role.RESPONSABLE, c -> c.noStore().json(service.lister()));
        r.post("/api/promotions/globales", Role.RESPONSABLE, c -> c.noStore().status(201).json(
                service.enregistrer(null, c.body(PromotionGlobaleService.Demande.class), c.currentUser().id())));
        r.put("/api/promotions/globales/{id}", Role.RESPONSABLE, c -> c.noStore().json(
                service.enregistrer(c.pathLong("id"), c.body(PromotionGlobaleService.Demande.class), c.currentUser().id())));
    }
}
