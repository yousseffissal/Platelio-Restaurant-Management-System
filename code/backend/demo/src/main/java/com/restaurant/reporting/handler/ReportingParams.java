package com.restaurant.reporting.handler;

import com.restaurant.core.Context;
import com.restaurant.core.exception.ValidationException;
import java.time.DateTimeException;
import java.time.LocalDate;

final class ReportingParams {
    static LocalDate date(Context c, String nom, LocalDate defaut) {
        String v = c.queryParam(nom);
        try {
            return v == null ? defaut : LocalDate.parse(v);
        }
        catch (DateTimeException e) {
            throw new ValidationException("Date invalide : " + nom);
        }
    }

    static int limite(Context c) {
        String v = c.queryParam("limite");
        try {
            return v == null ? 5 : Math.max(1, Math.min(Integer.parseInt(v), 50));
        }
        catch (NumberFormatException e) {
            throw new ValidationException("Limite invalide");
        }
    }
}
