package com.restaurant.personnel.handler;

import com.restaurant.core.Context;
import com.restaurant.core.exception.ValidationException;
import java.time.DateTimeException;
import java.time.LocalDate;

final class Params {
    static LocalDate date(Context c, String nom, LocalDate defaut) {
        String v = c.queryParam(nom);
        try {
            return v == null ? defaut : LocalDate.parse(v);
        }
        catch (DateTimeException e) {
            throw new ValidationException("Date invalide : " + nom);
        }
    }

    static Long nombre(Context c, String nom) {
        String v = c.queryParam(nom);
        try {
            return v == null ? null : Long.valueOf(v);
        }
        catch (NumberFormatException e) {
            throw new ValidationException("Nombre invalide : " + nom);
        }
    }
}
