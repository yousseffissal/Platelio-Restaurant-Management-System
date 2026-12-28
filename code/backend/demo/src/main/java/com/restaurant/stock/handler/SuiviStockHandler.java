package com.restaurant.stock.handler;

import com.restaurant.core.Context;
import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.stock.dto.SuiviStockDtos.*;
import com.restaurant.stock.service.SuiviStockService;
import java.time.LocalDate;
import java.util.Set;

public final class SuiviStockHandler {
    public SuiviStockHandler(Router r, SuiviStockService s) {
        Set<Role> cuisine = Set.of(Role.RESPONSABLE, Role.CUISINIER);
        r.get("/api/stock/suivi/lots", cuisine, c -> c.noStore().json(s.lots()));
        r.get("/api/stock/controle", Role.RESPONSABLE, c -> c.noStore().json(s.etat()));
        r.get("/api/stock/controles", Role.RESPONSABLE, c -> c.noStore().json(s.controles(debut(c), fin(c))));
        r.post("/api/stock/controle", Role.RESPONSABLE, c -> c.json(s.confirmer(c.body(ConfirmationControle.class),
                c.currentUser().id())));
        r.post("/api/stock/lots/{id}/retrait-peremption", Role.RESPONSABLE, c -> {
            s.retirer(c.pathLong("id"), c.body(Retrait.class), c.currentUser().id());
            c.noContent();
        });
        r.get("/api/cuisine/lignes/{id}/prelevements", cuisine, c -> c.noStore().json(s.prelevements(c.pathLong("id"))));
        r.get("/api/stock/pertes", Role.RESPONSABLE, c -> c.noStore().json(s.pertes(debut(c), fin(c))));
        r.get("/api/finance/charges", Role.RESPONSABLE, c -> c.noStore().json(s.charges(debut(c), fin(c))));
        r.post("/api/finance/charges", Role.RESPONSABLE, c -> c.status(201).json(s.creerCharge(c.body(NouvelleCharge.class),
                c.currentUser().id())));
        r.patch("/api/finance/charges/{id}/annuler", Role.RESPONSABLE, c -> c.json(s.annulerCharge(c.pathLong("id"),
                c.body(AnnulationCharge.class), c.currentUser().id())));
        r.patch("/api/stock/lots/{id}/valorisation", Role.RESPONSABLE, c -> {
            s.valoriserLot(c.pathLong("id"), c.body(PrixLot.class), c.currentUser().id());
            c.noContent();
        });
        r.get("/api/finance/bilan", Role.RESPONSABLE, c -> c.noStore().json(s.bilan(debut(c), fin(c))));
    }

    private static LocalDate fin(Context c) {
        return StockParams.date(c, "fin", LocalDate.now());
    }

    private static LocalDate debut(Context c) {
        return StockParams.date(c, "debut", fin(c).withDayOfMonth(1));
    }
}
