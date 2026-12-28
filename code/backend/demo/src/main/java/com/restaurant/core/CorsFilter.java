package com.restaurant.core;

import com.sun.net.httpserver.*;
import java.io.IOException;

/** Gère les en-têtes CORS et les requêtes de prévalidation du navigateur. */
public class CorsFilter {
    private final String origin;

    public CorsFilter(String origin) {
        this.origin = origin;
    }

    /** Renvoie true si la requête (preflight) est terminée. */
    public boolean handle(HttpExchange ex) throws IOException {
        Headers h = ex.getResponseHeaders();
        h.set("Access-Control-Allow-Origin", origin);
        h.set("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
        h.set("Access-Control-Allow-Headers", "Authorization,Content-Type");
        if (!ex.getRequestMethod().equals("OPTIONS")) return false;
        ex.sendResponseHeaders(204, -1);
        return true;
    }
}
