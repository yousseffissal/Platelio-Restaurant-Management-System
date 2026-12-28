package com.restaurant.personnel.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.personnel.service.JournalService;
import com.restaurant.personnel.model.JournalCategorie;

import java.time.LocalDate;

public class JournalHandler {

    public JournalHandler(
            Router r,
            JournalService service) {

        r.get("/api/journal", Role.RESPONSABLE, c -> {

            LocalDate fin = Params.date(
                c, "fin", LocalDate.now()
            );

            LocalDate debut = Params.date(
                c, "debut", fin.minusDays(30)
            );

            Long employeId = Params.nombre(
                c, "employeId"
            );

            JournalCategorie categorie;
            try {
                categorie = JournalCategorie.fromParam(c.queryParam("categorie"));
            } catch (IllegalArgumentException e) {
                throw new ValidationException("Catégorie de journal invalide");
            }

            Long p = Params.nombre(c, "page");
            Long t = Params.nombre(c, "taille");

            long page = p == null ? 1 : p;
            long taille = t == null ? 20 : t;

            if (page < 1 || page > Integer.MAX_VALUE) {
                throw new ValidationException(
                    "Numéro de page invalide"
                );
            }

            if (taille < 1 || taille > 100) {
                throw new ValidationException(
                    "Taille de page : entre 1 et 100"
                );
            }

            c.json(service.chercher(
                employeId,
                debut,
                fin,
                (int) page,
                (int) taille,
                categorie, c.queryParam("q")
            ));
        });
    }
}
