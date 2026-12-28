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
import com.restaurant.stock.service.SuiviStockService;
import com.restaurant.stock.dao.SuiviStockDao;
import com.restaurant.stock.handler.SuiviStockHandler;
import com.restaurant.personnel.service.JournalService;
import com.restaurant.events.LignePreparationDemarreeEvent;
/** Assemble les services de stock et les abonnements aux événements métier. */
public class StockModule implements Module {
    public void createServices(AppContext ctx) {
        Database db = ctx.database();
        ctx.register(StockService.class, new StockService(new IngredientDao(db), new LotDao(db), new MouvementDao(db),
                new SqlBesoinsIngredients(db), db, ctx.get(JournalService.class)));
        ctx.register(SuiviStockService.class, new SuiviStockService(db, new SuiviStockDao(db), ctx.get(StockService.class),
                ctx.get(JournalService.class)));
    }

    public void registerRoutes(AppContext ctx) {
        StockService stock = ctx.get(StockService.class);
        new StockHandler(ctx.router(), stock);
        new SuiviStockHandler(ctx.router(), ctx.get(SuiviStockService.class));
        // Abonné critique : une rupture de stock annule le démarrage de la ligne
        ctx.eventBus().subscribe(LignePreparationDemarreeEvent.class, e -> stock.consommerPourLigne(e.ligneId(),
                e.commandeId(), e.employeId()));
        ctx.scheduler().every(24, TimeUnit.HOURS, stock::controlerPeremption);
    }
}
