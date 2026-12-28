package com.restaurant.core;

/** Contrat de construction des services puis d’enregistrement des routes. */
public interface Module {
    void createServices(AppContext ctx);
    void registerRoutes(AppContext ctx);
}
