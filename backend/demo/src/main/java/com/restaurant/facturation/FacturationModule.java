package com.restaurant.facturation;

import com.restaurant.commande.event.CommandeCreeeEvent;
import com.restaurant.core.AppContext;
import com.restaurant.core.Database;
import com.restaurant.core.Module;
import com.restaurant.facturation.dao.FactureDao;
import com.restaurant.facturation.dao.PaiementDao;
import com.restaurant.facturation.handler.FactureHandler;
import com.restaurant.facturation.handler.PaiementHandler;
import com.restaurant.facturation.service.FactureService;
import com.restaurant.facturation.service.PaiementService;
import com.restaurant.personnel.service.JournalService;

public class FacturationModule implements Module {
    @Override
    public void createServices(AppContext ctx) {
        Database db = ctx.database();
        FactureDao factures = new FactureDao(db);
        PaiementDao paiements = new PaiementDao(db);
        ctx.register(FactureService.class, new FactureService(factures, paiements, db));
        ctx.register(PaiementService.class, new PaiementService(factures, paiements, db, ctx.get(JournalService.class)));
    }

    @Override
    public void registerRoutes(AppContext ctx) {
        FactureService factureService = ctx.get(FactureService.class);
        ctx.eventBus().subscribe(CommandeCreeeEvent.class, factureService::genererPourCommande);
        new FactureHandler(ctx.router(), factureService);
        new PaiementHandler(ctx.router(), ctx.get(PaiementService.class));
    }
}
