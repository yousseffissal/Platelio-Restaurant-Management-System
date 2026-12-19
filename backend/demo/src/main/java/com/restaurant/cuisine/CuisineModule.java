package com.restaurant.cuisine;

import com.restaurant.core.AppContext;
import com.restaurant.core.Database;
import com.restaurant.core.Module;
import com.restaurant.cuisine.dao.IncidentCuisineDao;
import com.restaurant.cuisine.dao.PosteCuisineDao;
import com.restaurant.cuisine.handler.CuisineHandler;
import com.restaurant.cuisine.service.CuisineService;

public class CuisineModule implements Module {
    @Override
    public void createServices(AppContext ctx) {
        Database db = ctx.database();
        ctx.register(CuisineService.class, new CuisineService(
                new PosteCuisineDao(db),
                new IncidentCuisineDao(db)
        ));
    }

    @Override
    public void registerRoutes(AppContext ctx) {
        new CuisineHandler(ctx.router(), ctx.get(CuisineService.class));
    }
}