package com.restaurant.catalogue;

import com.restaurant.catalogue.dao.ProduitDao;
import com.restaurant.catalogue.dao.PreferenceProduitDao;
import com.restaurant.catalogue.handler.PreferenceProduitHandler;
import com.restaurant.catalogue.service.PreferenceProduitService;
import com.restaurant.catalogue.dao.CategorieDao;
import com.restaurant.catalogue.handler.CategorieHandler;
import com.restaurant.catalogue.handler.ProduitImageHandler;
import com.restaurant.catalogue.media.ProduitImageStorage;
import com.restaurant.catalogue.service.ImageProduitService;
import java.nio.file.Path;
import com.restaurant.catalogue.service.CategorieService;
import com.restaurant.catalogue.handler.CatalogueHandler;
import com.restaurant.catalogue.service.CatalogueService;
import com.restaurant.core.AppContext;
import com.restaurant.core.Module;
import com.restaurant.personnel.service.JournalService;

/** Assemble les services et les routes du catalogue. */
public class CatalogueModule implements Module {
    @Override
    public void createServices(AppContext ctx) {
        CategorieService categories = new CategorieService(new CategorieDao(ctx.database()),
                ctx.database(), ctx.get(JournalService.class));
        ctx.register(CategorieService.class, categories);
        ProduitDao produits = new ProduitDao(ctx.database());
        PreferenceProduitDao preferences = new PreferenceProduitDao(ctx.database());
        CatalogueService catalogue = new CatalogueService(
                produits, ctx.database(), ctx.get(JournalService.class), categories, preferences);
        ctx.register(CatalogueService.class, catalogue);
        ctx.register(PreferenceProduitService.class, new PreferenceProduitService(
                preferences, produits, catalogue, ctx.database()));
        String dossier = ctx.config().getOrDefault("catalogue.images.dir", "../uploads/produits");
        if (dossier.isBlank()) throw new IllegalStateException("catalogue.images.dir ne doit pas être vide");
        ProduitImageStorage stockage = new ProduitImageStorage(Path.of(dossier));
        ctx.register(ImageProduitService.class, new ImageProduitService(
                produits, stockage, ctx.database(), ctx.get(JournalService.class)));
    }

    @Override
    public void registerRoutes(AppContext ctx) {
        new CategorieHandler(ctx.router(), ctx.get(CategorieService.class));
        new CatalogueHandler(ctx.router(), ctx.get(CatalogueService.class));
        new ProduitImageHandler(ctx.router(), ctx.get(ImageProduitService.class));
        new PreferenceProduitHandler(ctx.router(), ctx.get(PreferenceProduitService.class));
    }
}
