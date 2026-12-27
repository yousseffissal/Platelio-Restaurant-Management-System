package com.restaurant.catalogue.handler;

import com.restaurant.catalogue.dto.DisponibiliteProduitRequest;
import com.restaurant.catalogue.dto.ProduitRequest;
import com.restaurant.catalogue.model.CategorieProduit;
import com.restaurant.catalogue.service.CatalogueService;
import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.core.exception.ValidationException;
import java.util.Locale;

public class CatalogueHandler {

    public CatalogueHandler(Router r, CatalogueService catalogue) {
        // Le catalogue public ne renvoie jamais de produit indisponible, même avec un JWT.
        r.get("/api/catalogue/produits", Role.PUBLIC, c -> c.noStore().json(catalogue.listerPublic(
                c.queryParam("q"), categorie(c.queryParam("categorie")), identifiant(c.queryParam("categorieId")),
                booleen(c.queryParam("special")), booleen(c.queryParam("promotion")),
                entier(c.queryParam("page"), 1, "page"),
                entier(c.queryParam("taille"), 20, "taille"))));

        r.get("/api/catalogue/produits/{id}", Role.PUBLIC,
                c -> c.noStore().json(catalogue.getPublic(c.pathLong("id"))));

        r.get("/api/catalogue/tendances", Role.PUBLIC, c -> c.noStore().json(
                catalogue.tendances(entier(c.queryParam("limite"), 4, "limite"))));

        r.get("/api/catalogue/nouveautes", Role.PUBLIC, c -> c.noStore().json(
                catalogue.nouveautes(entier(c.queryParam("limite"), 4, "limite"))));

        // Administration : le rôle RESPONSABLE garde l'accès à tous les produits.
        r.get("/api/produits", Role.RESPONSABLE, c -> c.json(catalogue.listerAdministration(
                c.queryParam("q"), categorie(c.queryParam("categorie")), identifiant(c.queryParam("categorieId")),
                booleen(c.queryParam("disponible")),
                booleen(c.queryParam("special")), booleen(c.queryParam("promotion")),
                entier(c.queryParam("page"), 1, "page"),
                entier(c.queryParam("taille"), 20, "taille"))));

        r.get("/api/produits/{id}", Role.RESPONSABLE,
                c -> c.json(catalogue.getAdministration(c.pathLong("id"))));

        r.post("/api/produits", Role.RESPONSABLE, c -> c.status(201).json(
                catalogue.creer(c.body(ProduitRequest.class), c.currentUser().id())));

        r.put("/api/produits/{id}", Role.RESPONSABLE, c -> c.json(
                catalogue.modifier(c.pathLong("id"), c.body(ProduitRequest.class), c.currentUser().id())));

        r.patch("/api/produits/{id}/disponibilite", Role.RESPONSABLE, c -> c.json(
                catalogue.changerDisponibilite(c.pathLong("id"),
                        c.body(DisponibiliteProduitRequest.class).valeur(), c.currentUser().id())));
    }

    private static CategorieProduit categorie(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return CategorieProduit.valueOf(raw.strip().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new ValidationException("Catégorie de produit invalide");
        }
    }

    private static Long identifiant(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            long id = Long.parseLong(raw.strip());
            if (id <= 0) throw new NumberFormatException();
            return id;
        } catch (NumberFormatException e) {
            throw new ValidationException("categorieId invalide");
        }
    }

    private static int entier(String raw, int defaut, String champ) {
        if (raw == null || raw.isBlank()) return defaut;
        try {
            return Integer.parseInt(raw.strip());
        } catch (NumberFormatException e) {
            throw new ValidationException("Paramètre invalide : " + champ);
        }
    }

    private static Boolean booleen(String raw) {
        if (raw == null || raw.isBlank()) return null;
        return switch (raw.strip().toLowerCase(Locale.ROOT)) {
            case "true" -> true;
            case "false" -> false;
            default -> throw new ValidationException("Paramètre booléen : true ou false attendu");
        };
    }
}
