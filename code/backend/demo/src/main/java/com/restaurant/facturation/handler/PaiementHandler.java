package com.restaurant.facturation.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.facturation.dto.PaiementRequest;
import com.restaurant.facturation.dto.RemboursementRequest;
import com.restaurant.facturation.service.PaiementService;

/** Expose les opérations de paiement et de remboursement. */
public class PaiementHandler {
    public PaiementHandler(Router r, PaiementService service) {
        r.post("/api/factures/{id}/paiements", Role.CAISSIER, c -> {
            PaiementRequest req = c.body(PaiementRequest.class);
            req.validate();
            c.noStore().status(201).json(service.encaisser(c.pathLong("id"), req, c.currentUser()));
        });

        r.post("/api/paiements/{id}/remboursement", Role.CAISSIER, c -> {
            RemboursementRequest req = c.body(RemboursementRequest.class);
            req.validate();
            c.noStore().json(service.rembourser(c.pathLong("id"), req, c.currentUser()));
        });
    }
}
