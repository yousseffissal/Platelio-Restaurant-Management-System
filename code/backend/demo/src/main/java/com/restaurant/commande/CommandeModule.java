package com.restaurant.commande;

import com.restaurant.catalogue.service.CatalogueService;
import com.restaurant.commande.dao.CommandeDao;
import com.restaurant.commande.dao.HistoriqueCommandeDao;
import com.restaurant.commande.dao.LigneCommandeDao;
import com.restaurant.commande.handler.CommandeHandler;
import com.restaurant.commande.handler.CommandePortailHandler;
import com.restaurant.commande.service.CommandePortailService;
import com.restaurant.commande.service.CommandeService;
import com.restaurant.core.AppContext;
import com.restaurant.core.Database;
import com.restaurant.core.Module;

/** Assemble les services et les routes du cycle des commandes. */
public class CommandeModule implements Module {
    @Override
    public void createServices(AppContext ctx) {
        Database db = ctx.database();
        ctx.register(CommandeService.class, new CommandeService(
                new CommandeDao(db),
                new LigneCommandeDao(db),
                new HistoriqueCommandeDao(db),
                db,
                ctx.eventBus(),
                ctx.get(CatalogueService.class)
        ));
        ctx.register(CommandePortailService.class, new CommandePortailService(db,
                ctx.get(CommandeService.class), ctx.get(CatalogueService.class)));
    }

    @Override
    public void registerRoutes(AppContext ctx) {
        var service = ctx.get(CommandeService.class);
        ctx.eventBus().subscribe(com.restaurant.events.PreparationDemarreeEvent.class, e -> service.statutDepuisCuisine(e.commandeId(),
                com.restaurant.commande.model.StatutCommande.EN_PREPARATION, e.employeId()));
        ctx.eventBus().subscribe(com.restaurant.events.CommandePreteEvent.class, e -> service.statutDepuisCuisine(e.commandeId(),
                com.restaurant.commande.model.StatutCommande.PRETE, e.employeId()));
        new CommandeHandler(ctx.router(), ctx.get(CommandeService.class));
        new CommandePortailHandler(ctx.router(), ctx.get(CommandeService.class), ctx.get(CommandePortailService.class));
    }
}
