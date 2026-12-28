package com.restaurant.fournisseur;

import com.restaurant.core.AppContext;
import com.restaurant.core.Database;
import com.restaurant.core.Module;
import com.restaurant.fournisseur.dao.CommandeFournisseurDao;
import com.restaurant.fournisseur.dao.FournisseurDao;
import com.restaurant.fournisseur.dao.InvitationFournisseurDao;
import com.restaurant.fournisseur.mail.SmtpFournisseurMailer;
import com.restaurant.fournisseur.service.InvitationFournisseurService;
import com.restaurant.personnel.service.JournalService;
import java.time.Clock;
import com.restaurant.fournisseur.dao.LigneCommandeFournisseurDao;
import com.restaurant.fournisseur.handler.FournisseurHandler;
import com.restaurant.fournisseur.service.CommandeFournisseurService;
import com.restaurant.fournisseur.service.FournisseurService;
import com.restaurant.stock.service.StockService;

/** Assemble les services d’approvisionnement et de communication fournisseur. */
public class FournisseurModule implements Module {
    /** StockModule doit être chargé avant FournisseurModule dans Main. */
    public void createServices(AppContext ctx) {
        Database db = ctx.database();
        FournisseurService fournisseurs = new FournisseurService(new FournisseurDao(db), db);
        ctx.register(FournisseurService.class, fournisseurs);
        var commandes = new CommandeFournisseurDao(db);
        var lignes = new LigneCommandeFournisseurDao(db);
        var invitations = new InvitationFournisseurDao(db);
        var stock = ctx.get(StockService.class);
        var gestion = new CommandeFournisseurService(commandes, lignes, fournisseurs, stock, db, invitations);
        ctx.register(CommandeFournisseurService.class, gestion);
        ctx.register(InvitationFournisseurService.class, new InvitationFournisseurService(db, commandes, lignes,
                invitations, fournisseurs, gestion, stock, ctx.get(JournalService.class),
                new SmtpFournisseurMailer(ctx.config()), ctx.config(), Clock.systemUTC()));
    }

    public void registerRoutes(AppContext ctx) {
        new FournisseurHandler(ctx.router(), ctx.get(FournisseurService.class), ctx.get(CommandeFournisseurService.class),
                ctx.get(InvitationFournisseurService.class));
    }
}
