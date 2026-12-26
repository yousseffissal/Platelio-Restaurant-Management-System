package com.restaurant.livraison.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.core.exception.ForbiddenException;
import com.restaurant.livraison.dto.LivraisonRequest;
import com.restaurant.livraison.dto.StatutLivraisonRequest;
import com.restaurant.livraison.model.StatutLivraison;
import com.restaurant.livraison.service.LivraisonService;
import java.util.Locale;
import java.util.Set;

public class LivraisonHandler {
    record AssignationRequest(Long employeId) {}

    public LivraisonHandler(Router r, LivraisonService service) {
        Set<Role> createurs = Set.of(Role.RESPONSABLE, Role.CAISSIER);
        Set<Role> livreursOuResp = Set.of(Role.RESPONSABLE, Role.LIVREUR);

        Set<Role> lectureDetail = Set.of(Role.RESPONSABLE, Role.CAISSIER, Role.LIVREUR);

        r.get("/api/livraisons", createurs, c -> {
            StatutLivraison statut = parseStatut(c.queryParam("statut"));
            Long employeId = parseLong(c.queryParam("employeId"), "employeId");
            int page = parseInt(c.queryParam("page"), 1, 1, 100000, "page");
            int taille = parseInt(c.queryParam("taille"), 20, 1, 100, "taille");
            c.noStore().json(service.lister(statut, employeId, page, taille));
        });

        r.get("/api/livraisons/mes-livraisons", Role.LIVREUR, c -> {
            StatutLivraison statut = parseStatut(c.queryParam("statut"));
            int page = parseInt(c.queryParam("page"), 1, 1, 100000, "page");
            int taille = parseInt(c.queryParam("taille"), 20, 1, 100, "taille");
            String recherche = c.queryParam("q");
            if (recherche != null && recherche.length() > 150) throw new ValidationException("Recherche trop longue");
            c.noStore().json("true".equals(c.queryParam("actives"))
                    ? service.listerActives(statut, c.currentUser().id(), page, taille, recherche)
                    : service.lister(statut, c.currentUser().id(), page, taille));
        });

        r.get("/api/livraisons/{id}", lectureDetail, c ->
                c.json(service.getById(c.pathLong("id"), c.currentUser())));

        r.post("/api/livraisons", createurs, c -> {
            LivraisonRequest req = c.body(LivraisonRequest.class);
            req.validate();
            if (req.employeId() != null && c.currentUser().role() != Role.RESPONSABLE)
                throw new ForbiddenException("L'affectation d'un livreur est réservée au responsable");
            c.status(201).json(service.creer(req));
        });

        r.patch("/api/livraisons/{id}/assigner", Role.RESPONSABLE, c -> {
            AssignationRequest req = c.body(AssignationRequest.class);
            if (req.employeId() == null || req.employeId() <= 0) {
                throw new ValidationException("Employé obligatoire");
            }
            c.json(service.assigner(c.pathLong("id"), req.employeId()));
        });

        r.patch("/api/livraisons/{id}/statut", livreursOuResp, c -> {
            StatutLivraisonRequest req = c.body(StatutLivraisonRequest.class);
            req.validate();
            c.json(service.changerStatut(c.pathLong("id"), req, c.currentUser()));
        });
    }

    private static StatutLivraison parseStatut(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return StatutLivraison.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new ValidationException("Statut inconnu");
        }
    }

    private static Long parseLong(String raw, String champ) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return Long.valueOf(raw.trim());
        } catch (NumberFormatException e) {
            throw new ValidationException("Paramètre invalide : " + champ);
        }
    }

    private static int parseInt(String raw, int defaut, int min, int max, String champ) {
        if (raw == null || raw.isBlank()) {
            return defaut;
        }
        try {
            return Math.max(min, Math.min(Integer.parseInt(raw.trim()), max));
        } catch (NumberFormatException e) {
            throw new ValidationException("Paramètre invalide : " + champ);
        }
    }
}
