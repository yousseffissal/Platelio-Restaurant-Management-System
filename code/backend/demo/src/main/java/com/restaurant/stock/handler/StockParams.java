package com.restaurant.stock.handler;

import com.restaurant.core.Context;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.stock.model.TypeMouvementStock;
import java.time.DateTimeException;
import java.time.LocalDate;

final class StockParams {
    static Long longOuNull(Context c, String nom) {
        String v = c.queryParam(nom);
        try {
            return v == null ? null : Long.valueOf(v);
        }
        catch (NumberFormatException e) {
            throw new ValidationException("Nombre invalide : " + nom);
        }
    }

    static int entier(Context c, String nom, int defaut) {
        String v = c.queryParam(nom);
        try {
            return v == null ? defaut : Math.max(0, Math.min(Integer.parseInt(v), 3650));
        }
        catch (NumberFormatException e) {
            throw new ValidationException("Nombre invalide : " + nom);
        }
    }

    static LocalDate date(Context c, String nom, LocalDate defaut) {
        String v = c.queryParam(nom);
        try {
            return v == null ? defaut : LocalDate.parse(v);
        }
        catch (DateTimeException e) {
            throw new ValidationException("Date invalide : " + nom);
        }
    }

    static TypeMouvementStock type(Context c) {
        String v = c.queryParam("type");
        try {
            return v == null ? null : TypeMouvementStock.valueOf(v);
        }
        catch (IllegalArgumentException e) {
            throw new ValidationException("Type de mouvement inconnu");
        }
    }
}
