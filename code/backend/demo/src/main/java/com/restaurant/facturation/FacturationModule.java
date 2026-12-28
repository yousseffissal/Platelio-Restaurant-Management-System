package com.restaurant.facturation;

import com.restaurant.caisse.dao.CaisseDao;
import com.restaurant.commande.dao.CommandeDao;
import com.restaurant.commande.event.CommandeAnnuleeEvent;
import com.restaurant.commande.event.CommandeCreeeEvent;
import com.restaurant.commande.service.CommandeService;
import com.restaurant.core.AppContext;
import com.restaurant.core.Database;
import com.restaurant.core.Module;
import com.restaurant.facturation.dao.FactureDao;
import com.restaurant.facturation.dao.PaiementDao;
import com.restaurant.facturation.handler.FactureHandler;
import com.restaurant.facturation.handler.PromotionGlobaleHandler;
import com.restaurant.facturation.service.PromotionGlobaleService;
import com.restaurant.facturation.handler.PaiementHandler;
import com.restaurant.facturation.service.FactureService;
import com.restaurant.facturation.service.PaiementService;
import com.restaurant.personnel.service.JournalService;
import java.time.Clock;
import java.time.ZoneId;

/** Assemble les services de facturation, de paiement et de promotions globales. */
public class FacturationModule implements Module {
    @Override
    public void createServices(AppContext ctx) {
        Database db = ctx.database();
        ZoneId zone = ZoneId.of(ctx.config().getOrDefault("caisse.zone", "Africa/Casablanca"));
        FactureDao factures = new FactureDao(db);
        PaiementDao paiements = new PaiementDao(db);
        CommandeDao commandes = new CommandeDao(db);
        CaisseDao caisse = new CaisseDao(db);
        FactureService factureService = new FactureService(factures, paiements, commandes, db);

        ctx.register(PromotionGlobaleService.class, new PromotionGlobaleService(db, ctx.get(JournalService.class)));
        ctx.register(FactureDao.class, factures);
        ctx.register(PaiementDao.class, paiements);
        ctx.register(FactureService.class, factureService);
        ctx.register(PaiementService.class, new PaiementService(
                factures,
                paiements,
                factureService,
                commandes,
                ctx.get(CommandeService.class),
                caisse,
                db,
                ctx.get(JournalService.class),
                Clock.system(zone)
        ));
    }

    @Override
    public void registerRoutes(AppContext ctx) {
        FactureService factureService = ctx.get(FactureService.class);
        ctx.eventBus().subscribe(CommandeCreeeEvent.class, factureService::genererPourCommande);
        ctx.eventBus().subscribe(CommandeAnnuleeEvent.class, factureService::annulerPourCommande);
        new FactureHandler(ctx.router(), factureService);
        new PromotionGlobaleHandler(ctx.router(), ctx.get(PromotionGlobaleService.class));
        new PaiementHandler(ctx.router(), ctx.get(PaiementService.class));
    }
}
