package com.restaurant.stock;

import java.util.concurrent.TimeUnit;

import com.restaurant.core.AppContext;
import com.restaurant.core.Database;
import com.restaurant.core.Module;
import com.restaurant.stock.dao.IngredientDao;
import com.restaurant.stock.dao.LotDao;
import com.restaurant.stock.dao.MouvementDao;
import com.restaurant.stock.dao.SqlBesoinsIngredients;
import com.restaurant.stock.handler.StockHandler;
import com.restaurant.stock.service.StockService;
import com.restaurant.events.LignePreparationDemarreeEvent;
public class StockModule implements Module {
    public void createServices(AppContext ctx) {
        Database db = ctx.database();
        ctx.register(StockService.class, new StockService(new IngredientDao(db), new LotDao(db), new MouvementDao(db),
                new SqlBesoinsIngredients(db), db));
    }
    public void registerRoutes(AppContext ctx) {
        StockService stock = ctx.get(StockService.class);
        new StockHandler(ctx.router(), stock);
        // Abonné critique : une rupture de stock annule la confirmation de la commande
        ctx.eventBus().subscribe(LignePreparationDemarreeEvent.class, e -> stock.consommerPourLigne(e.ligneId(), e.commandeId(), e.employeId()));
        ctx.scheduler().every(24, TimeUnit.HOURS, stock::controlerPeremption);
    }
}

