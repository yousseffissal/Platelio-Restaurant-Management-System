package com.restaurant.fournisseur;

import com.restaurant.core.AppContext;
import com.restaurant.core.Database;
import com.restaurant.core.Module;
import com.restaurant.fournisseur.dao.CommandeFournisseurDao;
import com.restaurant.fournisseur.dao.FournisseurDao;
import com.restaurant.fournisseur.dao.LigneCommandeFournisseurDao;
import com.restaurant.fournisseur.handler.FournisseurHandler;
import com.restaurant.fournisseur.service.CommandeFournisseurService;
import com.restaurant.fournisseur.service.FournisseurService;
import com.restaurant.stock.service.StockService;

public class FournisseurModule implements Module {
    /** StockModule doit être chargé avant FournisseurModule dans Main. */
    public void createServices(AppContext ctx) {
        Database db = ctx.database();
        FournisseurService fournisseurs = new FournisseurService(new FournisseurDao(db), db);
        ctx.register(FournisseurService.class, fournisseurs);
        ctx.register(CommandeFournisseurService.class, new CommandeFournisseurService(new CommandeFournisseurDao(db),
                new LigneCommandeFournisseurDao(db), fournisseurs, ctx.get(StockService.class), db));
    }
    public void registerRoutes(AppContext ctx) {
        new FournisseurHandler(ctx.router(), ctx.get(FournisseurService.class), ctx.get(CommandeFournisseurService.class));
    }
}
