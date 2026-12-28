package com.restaurant.core;

import com.restaurant.core.exception.AppException;
import java.io.IOException;
import java.sql.SQLIntegrityConstraintViolationException;
import java.util.Map;

/** Convertit les exceptions en réponses HTTP cohérentes. */
public final class ErrorHandler {
    private ErrorHandler() {}

    public static void handle(Context ctx, Exception e) {
        int status = 500;
        String message = "Erreur interne";
        if (e instanceof AppException a) {
            status = a.status();
            message = a.getMessage();
        }
        else if (e instanceof DataAccessException && e.getCause() instanceof SQLIntegrityConstraintViolationException) {
            status = 409;
            message = "Conflit avec les données existantes";
        } else e.printStackTrace();
        if (ctx.sent()) return;
        try {
            ctx.status(status).json(Map.of("status", status, "message", message));
        }
        catch (IOException io) {
            System.err.println("Réponse impossible : " + io.getMessage());
        }
    }
}
