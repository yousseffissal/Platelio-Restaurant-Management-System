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

/** Expose les routes de consultation et d’édition des factures. */
public class FactureHandler {
    public FactureHandler(Router r, FactureService service) {
        Set<Role> caissierOuResp = Set.of(Role.RESPONSABLE, Role.CAISSIER);
        Set<Role> consultationCommande = Set.of(Role.RESPONSABLE, Role.CAISSIER, Role.SERVEUR);

        r.get("/api/factures", caissierOuResp, c -> {
            StatutFacture statut = parseStatut(c.queryParam("statut"));
            LocalDate debut = parseDate(c.queryParam("debut"), "debut");
            LocalDate fin = parseDate(c.queryParam("fin"), "fin");
            int page = entier(c.queryParam("page"), 1, 100000);
            int taille = entier(c.queryParam("taille"), 20, 100);
            c.noStore().json(service.lister(statut, debut, fin, page, taille));
        });

        r.get("/api/factures/reference", caissierOuResp, c -> c.noStore().json(service.parReference(c.queryParam("ref"))));
        r.get("/api/factures/commande/{id}/addition", consultationCommande, c -> c.noStore().binary(service.addition(c.pathLong("id"),
                c.currentUser()), "application/pdf"));
        r.get("/api/factures/{id}", caissierOuResp, c ->
                c.noStore().json(service.getById(c.pathLong("id"))));

        r.get("/api/factures/{id}/remboursements", caissierOuResp, c -> c.noStore().json(service.remboursements(c.pathLong("id"))));
        r.get("/api/factures/{id}/pdf", caissierOuResp, c -> {
            byte[] pdf = service.exporterPdf(c.pathLong("id"));
            c.noStore().binary(pdf, "application/pdf");
        });

        r.get("/api/factures/commande/{id}", consultationCommande, c ->
                c.noStore().json(service.getByCommandeId(c.pathLong("id"), c.currentUser())));

        r.delete("/api/factures/{id}/promotion", caissierOuResp, c -> c.noStore().json(service.appliquerPromotion(c.pathLong("id"),
                null, c.currentUser())));
        r.post("/api/factures/{id}/promotion", caissierOuResp, c -> {
            PromotionRequest req = c.body(PromotionRequest.class);
            req.validate();
            c.noStore().json(service.appliquerPromotion(c.pathLong("id"), req.code(), c.currentUser()));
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

    private static int entier(String raw, int defaut, int max) {
        if (raw == null || raw.isBlank()) return defaut;
        try {
            int n = Integer.parseInt(raw.trim());
            if (n < 1 || n > max) throw new NumberFormatException();
            return n;
        } catch (NumberFormatException e) {
            throw new ValidationException("Pagination invalide");
        }
    }
}
