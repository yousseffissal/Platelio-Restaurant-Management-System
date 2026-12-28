package com.restaurant.salle;

import com.restaurant.client.service.ClientService;
import com.restaurant.core.AppContext;
import com.restaurant.core.Database;
import com.restaurant.core.Module;
import com.restaurant.salle.dao.ReservationDao;
import com.restaurant.salle.dao.TableDao;
import com.restaurant.salle.handler.ReservationHandler;
import com.restaurant.salle.handler.TableHandler;
import com.restaurant.salle.service.ReservationService;
import com.restaurant.salle.service.TableService;

/** Assemble les services des tables, des visites et des réservations. */
public class SalleModule implements Module {
    /** ClientModule doit être chargé avant SalleModule dans Main. */
    public void createServices(AppContext ctx) {
        Database db = ctx.database();
        TableDao tables = new TableDao(db);
        ReservationDao reservations = new ReservationDao(db);
        ctx.register(TableService.class, new TableService(tables, reservations, db));
        ctx.register(ReservationService.class, new ReservationService(reservations, tables, ctx.get(ClientService.class),
                db));
    }

    public void registerRoutes(AppContext ctx) {
        new TableHandler(ctx.router(), ctx.get(TableService.class));
        new ReservationHandler(ctx.router(), ctx.get(ReservationService.class));
        ctx.scheduler().every(1, java.util.concurrent.TimeUnit.MINUTES, ctx.get(ReservationService.class)::actualiser);
        // La salle valide le départ réel après encaissement; la caisse ne libère pas une table occupée.
    }
}
