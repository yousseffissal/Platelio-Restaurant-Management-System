package com.restaurant.caisse.handler;

import com.restaurant.caisse.dto.CaisseDtos.*;
import com.restaurant.caisse.service.CaisseService;
import com.restaurant.core.*;
import com.restaurant.core.exception.ValidationException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Set;

/** Expose les opérations de caisse autorisées par rôle. */
public final class CaisseHandler {
    public CaisseHandler(Router r, CaisseService service) {
        Set<Role> lecture = Set.of(Role.RESPONSABLE, Role.CAISSIER);
        r.get("/api/caisse/livreurs", Role.CAISSIER, c -> c.noStore().json(service.livreurs()));
        r.get("/api/caisse/livreurs/{id}", Role.CAISSIER,
                c -> c.noStore().json(service.remise(c.pathLong("id"))));
        r.post("/api/caisse/livreurs/{id}/encaisser", Role.CAISSIER,
                c -> c.noStore().status(201).json(service.encaisserLivreur(c.pathLong("id"),
                        c.body(RemiseRequest.class), c.currentUser())));
        r.post("/api/caisse/commandes/{id}/encaisser", Role.CAISSIER,
                c -> c.noStore().status(201).json(service.encaisserCommande(c.pathLong("id"),
                        c.body(MontantRequest.class), c.currentUser())));
        r.get("/api/caisse/jours", lecture,
                c -> c.noStore().json(service.jours(entier(c.queryParam("page"), 1, 100000),
                        entier(c.queryParam("taille"), 10, 100))));
        r.get("/api/caisse/jour", lecture, c -> {
            String raw = c.queryParam("date");
            LocalDate date;
            try {
                date = raw == null || raw.isBlank() ? service.aujourdHui() : LocalDate.parse(raw);
            }
            catch (DateTimeParseException e) {
                throw new ValidationException("Date invalide");
            }
            c.noStore().json(service.detailJour(date, entier(c.queryParam("page"), 1, 100000),
                    entier(c.queryParam("taille"), 12, 100)));
        });
    }

    private static int entier(String raw, int defaut, int max) {
        if (raw == null || raw.isBlank()) return defaut;
        try {
            int n = Integer.parseInt(raw);
            if (n < 1 || n > max) throw new NumberFormatException();
            return n;
        } catch (NumberFormatException e) {
            throw new ValidationException("Pagination invalide");
        }
    }
}
