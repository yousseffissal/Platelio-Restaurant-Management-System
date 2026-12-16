package com.restaurant.core;

public interface Module {
    void createServices(AppContext ctx);
    void registerRoutes(AppContext ctx);
}

