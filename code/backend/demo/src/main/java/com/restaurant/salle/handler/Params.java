package com.restaurant.salle.handler;

import com.restaurant.core.Context;
import com.restaurant.core.exception.ValidationException;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.LocalDateTime;

final class Params {
    static LocalDateTime dateTime(Context c, String nom) {
        String v = c.queryParam(nom);
        if (v == null) throw new ValidationException("Paramètre obligatoire : " + nom);
        try {
            return LocalDateTime.parse(v);
        }
        catch (DateTimeException e) {
            throw new ValidationException("Date et heure invalides : " + nom);
        }
    }

    static LocalDate dateOuNull(Context c, String nom) {
        String v = c.queryParam(nom);
        try {
            return v == null ? null : LocalDate.parse(v);
        }
        catch (DateTimeException e) {
            throw new ValidationException("Date invalide : " + nom);
        }
    }

    static int entier(Context c, String nom, int defaut) {
        String v = c.queryParam(nom);
        try {
            return v == null ? defaut : Integer.parseInt(v);
        }
        catch (NumberFormatException e) {
            throw new ValidationException("Nombre invalide : " + nom);
        }
    }
}
