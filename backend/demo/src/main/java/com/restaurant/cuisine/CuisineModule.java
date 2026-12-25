package com.restaurant.cuisine;

import com.restaurant.core.AppContext;
import com.restaurant.core.Database;
import com.restaurant.core.Module;
import com.restaurant.cuisine.dao.IncidentCuisineDao;
import com.restaurant.cuisine.dao.LigneCuisineDao;
import com.restaurant.cuisine.dao.PosteCuisineDao;
import com.restaurant.cuisine.handler.CuisineHandler;
import com.restaurant.cuisine.handler.PreparationHandler;
import com.restaurant.cuisine.service.CuisineService;
import com.restaurant.cuisine.service.PreparationService;
import com.restaurant.events.CommandeConfirmeeEvent;
import com.restaurant.cuisine.listener.CuisineListener;

public class CuisineModule implements Module {
    @Override
    public void createServices(AppContext ctx) {
        Database db = ctx.database();
        ctx.register(CuisineService.class, new CuisineService(
                new PosteCuisineDao(db),
                new IncidentCuisineDao(db)
        ));
        // createServices
ctx.register(PreparationService.class,
        new PreparationService(new LigneCuisineDao(ctx.database()), ctx.database(), ctx.eventBus()));

// registerRoutes
PreparationService prep = ctx.get(PreparationService.class);
new PreparationHandler(ctx.router(), prep);
ctx.eventBus().subscribeSafe(CommandeConfirmeeEvent.class, new CuisineListener(prep)::onCommandeConfirmee);
    }

    @Override
    public void registerRoutes(AppContext ctx) {
        new CuisineHandler(ctx.router(), ctx.get(CuisineService.class));
    }
}