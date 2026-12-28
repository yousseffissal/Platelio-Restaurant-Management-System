package com.restaurant.caisse;

import com.restaurant.caisse.dao.CaisseDao;
import com.restaurant.caisse.handler.CaisseHandler;
import com.restaurant.caisse.service.CaisseService;
import com.restaurant.commande.dao.CommandeDao;
import com.restaurant.commande.service.CommandeService;
import com.restaurant.core.AppContext;
import com.restaurant.core.Module;
import com.restaurant.facturation.dao.FactureDao;
import com.restaurant.facturation.dao.PaiementDao;
import com.restaurant.facturation.service.FactureService;
import com.restaurant.personnel.service.JournalService;
import java.time.Clock;
import java.time.ZoneId;

/** Assemble les services et les routes d’encaissement. */
public final class CaisseModule implements Module {
    @Override public void createServices(AppContext ctx) {
        var db = ctx.database();
        var zone = ZoneId.of(ctx.config().getOrDefault("caisse.zone", "Africa/Casablanca"));
        ctx.register(CaisseService.class, new CaisseService(
                db,
                new CaisseDao(db),
                new CommandeDao(db),
                ctx.get(CommandeService.class),
                ctx.get(FactureDao.class),
                ctx.get(FactureService.class),
                ctx.get(PaiementDao.class),
                ctx.get(JournalService.class),
                Clock.system(zone)
        ));
    }

    @Override public void registerRoutes(AppContext ctx) {
        new CaisseHandler(ctx.router(), ctx.get(CaisseService.class));
    }
}
