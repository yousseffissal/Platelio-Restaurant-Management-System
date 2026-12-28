package com.restaurant.livraison;

import com.restaurant.core.AppContext;
import com.restaurant.commande.dao.CommandeDao;
import com.restaurant.personnel.dao.EmployeDao;
import com.restaurant.core.Database;
import com.restaurant.core.Module;
import com.restaurant.livraison.dao.LivraisonDao;
import com.restaurant.livraison.handler.LivraisonHandler;
import com.restaurant.livraison.service.LivraisonService;

/** Assemble les services et les routes du suivi des livraisons. */
public class LivraisonModule implements Module {
    @Override
    public void createServices(AppContext ctx) {
        Database db = ctx.database();
        ctx.register(LivraisonService.class, new LivraisonService(
                new LivraisonDao(db),
                db,
                ctx.eventBus(),
                new EmployeDao(db),
                new CommandeDao(db),
                ctx.get(com.restaurant.commande.service.CommandeService.class)
        ));
    }

    @Override
    public void registerRoutes(AppContext ctx) {
        new LivraisonHandler(ctx.router(), ctx.get(LivraisonService.class));
    }
}
