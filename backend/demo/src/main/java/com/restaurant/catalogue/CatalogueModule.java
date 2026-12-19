package com.restaurant.catalogue;

import com.restaurant.catalogue.dao.ProduitDao;
import com.restaurant.catalogue.handler.CatalogueHandler;
import com.restaurant.catalogue.service.CatalogueService;
import com.restaurant.core.AppContext;
import com.restaurant.core.Module;
import com.restaurant.personnel.service.JournalService;

public class CatalogueModule implements Module {
    @Override
    public void createServices(AppContext ctx) {
        ctx.register(CatalogueService.class, new CatalogueService(
                new ProduitDao(ctx.database()), ctx.database(), ctx.get(JournalService.class)));
    }

    @Override
    public void registerRoutes(AppContext ctx) {
        new CatalogueHandler(ctx.router(), ctx.get(CatalogueService.class));
    }
}
