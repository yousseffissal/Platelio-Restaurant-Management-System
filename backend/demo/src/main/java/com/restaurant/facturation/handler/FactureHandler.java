package com.restaurant.facturation.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.facturation.dto.PromotionRequest;
import com.restaurant.facturation.model.StatutFacture;
import com.restaurant.facturation.service.FactureService;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.util.Locale;
import java.util.Set;

public class FactureHandler {
    public FactureHandler(Router r, FactureService service) {
        Set<Role> caissierOuResp = Set.of(Role.RESPONSABLE, Role.CAISSIER);
        Set<Role> consultationCommande = Set.of(Role.RESPONSABLE, Role.CAISSIER, Role.SERVEUR);

        r.get("/api/factures", caissierOuResp, c -> {
            StatutFacture statut = parseStatut(c.queryParam("statut"));
            LocalDate debut = parseDate(c.queryParam("debut"), "debut");
            LocalDate fin = parseDate(c.queryParam("fin"), "fin");
            int page = parseInt(c.queryParam("page"), 1, 1, 100000, "page");
            int taille = parseInt(c.queryParam("taille"), 20, 1, 100, "taille");
            c.json(service.lister(statut, debut, fin, page, taille));
        });

        r.get("/api/factures/{id}", caissierOuResp, c ->
                c.json(service.getById(c.pathLong("id"))));

        r.get("/api/factures/commande/{id}", consultationCommande, c ->
                c.json(service.getByCommandeId(c.pathLong("id"))));

        r.post("/api/factures/{id}/promotion", caissierOuResp, c -> {
            PromotionRequest req = c.body(PromotionRequest.class);
            req.validate();
            c.json(service.appliquerPromotion(c.pathLong("id"), req.code()));
        });
    }

    private static StatutFacture parseStatut(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return StatutFacture.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new ValidationException("Statut de facture inconnu");
        }
    }

    private static LocalDate parseDate(String raw, String champ) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return LocalDate.parse(raw.trim());
        } catch (DateTimeException e) {
            throw new ValidationException("Date invalide : " + champ);
        }
    }

    private static int parseInt(String raw, int defaut, int min, int max, String champ) {
        if (raw == null || raw.isBlank()) return defaut;
        try {
            return Math.max(min, Math.min(Integer.parseInt(raw.trim()), max));
        } catch (NumberFormatException e) {
            throw new ValidationException("Paramètre invalide : " + champ);
        }
    }
}
