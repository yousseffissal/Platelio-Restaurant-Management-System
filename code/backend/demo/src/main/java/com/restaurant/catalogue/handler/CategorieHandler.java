package com.restaurant.catalogue.handler;

import com.restaurant.catalogue.dto.ActivationCategorieRequest;
import com.restaurant.catalogue.dto.CategorieRequest;
import com.restaurant.catalogue.model.CategorieProduit;
import com.restaurant.catalogue.service.CategorieService;
import com.restaurant.core.Role;
import com.restaurant.core.Router;

public class CategorieHandler {
    public CategorieHandler(Router r, CategorieService categories) {
        r.get("/api/catalogue/types", Role.PUBLIC, c -> c.json(CategorieProduit.values()));
        r.get("/api/catalogue/categories", Role.PUBLIC, c -> c.json(categories.listerPublic()));

        r.get("/api/categories", Role.RESPONSABLE, c -> c.json(categories.listerAdministration()));
        r.get("/api/categories/{id}", Role.RESPONSABLE, c -> c.json(categories.get(c.pathLong("id"))));
        r.post("/api/categories", Role.RESPONSABLE, c -> c.status(201).json(
                categories.creer(c.body(CategorieRequest.class), c.currentUser().id())));
        r.put("/api/categories/{id}", Role.RESPONSABLE, c -> c.json(
                categories.modifier(c.pathLong("id"), c.body(CategorieRequest.class), c.currentUser().id())));
        r.patch("/api/categories/{id}/activation", Role.RESPONSABLE, c -> c.json(
                categories.changerActivation(c.pathLong("id"),
                        c.body(ActivationCategorieRequest.class).valeur(), c.currentUser().id())));
    }
}
