package com.restaurant.commande.handler;

import com.restaurant.commande.dto.CommandeRequest;
import com.restaurant.commande.dto.StatutCommandeRequest;
import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.commande.model.StatutCommande;
import com.restaurant.commande.service.CommandeService;
import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.core.exception.ForbiddenException;
import java.util.Locale;
import java.util.Set;

/** Expose les routes de gestion des commandes du personnel. */
public class CommandeHandler {
    record AnnulationRequest(String motif) {}

    public CommandeHandler(Router r, CommandeService service) {
        Set<Role> priseCommande = Set.of(Role.RESPONSABLE, Role.SERVEUR, Role.CAISSIER);

        Set<Role> lecture = Set.of(Role.RESPONSABLE, Role.SERVEUR, Role.CAISSIER, Role.CUISINIER);

        r.get("/api/commandes", lecture, c -> {
            StatutCommande statut = parseEnum(StatutCommande.class, c.queryParam("statut"), "Statut");
            ModeConsommation mode = parseEnum(ModeConsommation.class, c.queryParam("mode"), "Mode de consommation");
            int page = parseInt(c.queryParam("page"), 1, 1, 100000, "page");
            int taille = parseInt(c.queryParam("taille"), 20, 1, 100, "taille");
            boolean actives = "true".equals(c.queryParam("actives"));
            String recherche = c.queryParam("q");
            if (recherche != null && recherche.length() > 150) throw new ValidationException("Recherche trop longue");
            c.noStore().json(service.listerVisible(statut, mode, page, taille, c.currentUser(),
                    actives, "asc".equals(c.queryParam("ordre")), recherche));
        });

        r.get("/api/commandes/{id}", lecture, c ->
                c.noStore().json(service.getVisible(c.pathLong("id"), c.currentUser())));

        r.post("/api/commandes", priseCommande, c -> {
            CommandeRequest req = c.body(CommandeRequest.class);
            req.validate();
            if (c.currentUser().role() == Role.SERVEUR && req.modeConsommation() != ModeConsommation.SUR_PLACE)
                throw new ForbiddenException("Le serveur gère les commandes sur place");
            c.status(201).json(service.creer(req, c.currentUser().id()));
        });

        r.patch("/api/commandes/{id}/statut", lecture, c -> {
            StatutCommandeRequest req = c.body(StatutCommandeRequest.class);
            req.validate();
            c.json(service.changerStatutPersonnel(c.pathLong("id"), req, c.currentUser()));
        });

        r.post("/api/commandes/{id}/annuler", priseCommande, c -> {
            AnnulationRequest req = c.body(AnnulationRequest.class);
            String motif = req.motif() == null || req.motif().isBlank() ? "Annulation de la commande" : req.motif();
            var statut = new StatutCommandeRequest(StatutCommande.ANNULEE, motif);
            statut.validate();
            c.json(service.changerStatutPersonnel(c.pathLong("id"), statut, c.currentUser()));
        });
    }

    private static <E extends Enum<E>> E parseEnum(Class<E> type, String raw, String champ) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return Enum.valueOf(type, raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new ValidationException(champ + " inconnu");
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
