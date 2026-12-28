package com.restaurant;

import com.restaurant.core.*;
import com.restaurant.core.Module;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.util.List;
import java.util.concurrent.Executors;

import com.restaurant.fournisseur.FournisseurModule;
import com.restaurant.personnel.PersonnelModule;
import com.restaurant.reporting.ReportingModule;
import com.restaurant.facturation.FacturationModule;
import com.restaurant.salle.SalleModule;
import com.restaurant.stock.StockModule;
import com.restaurant.client.ClientModule;
import com.restaurant.catalogue.CatalogueModule;
import com.restaurant.commande.CommandeModule;
import com.restaurant.cuisine.CuisineModule;
import com.restaurant.caisse.CaisseModule;
import com.restaurant.facturation.FacturationModule;
import com.restaurant.livraison.LivraisonModule;

/** Point d’entrée : initialise les modules, le serveur HTTP et l’arrêt propre des ressources. */
public class Main {
    public static void main(String[] args) throws Exception {
        AppContext ctx = new AppContext(Config.load());
        // Construire tous les services avant d’enregistrer les routes.
        List<Module> modules = List.of(
                new PersonnelModule(),
                new ClientModule(),
                new SalleModule(),
                new CatalogueModule(),
                new CommandeModule(),
                new CuisineModule(),
                new LivraisonModule(),
                new FacturationModule(),
                new CaisseModule(),
                new FacturationModule(),
                new StockModule(),
                new FournisseurModule(),
                new ReportingModule()
        );
        modules.forEach(m -> m.createServices(ctx));
        modules.forEach(m -> m.registerRoutes(ctx));
        new RestaurantSettings(ctx.database()).routes(ctx.router());

        int port = ctx.config().getInt("server.port");
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.setExecutor(Executors.newFixedThreadPool(ctx.config().getInt("server.threads")));
        server.createContext("/", ctx.router());
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            server.stop(1);
            ctx.scheduler().shutdown();
            ctx.database().close();
        }));
        server.start();
        System.out.println("Serveur démarré sur le port " + port);
    }
}
