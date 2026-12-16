package com.restaurant.commande.handler;

import com.restaurant.commande.dto.CommandeRequest;
import com.restaurant.commande.dto.StatutCommandeRequest;
import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.commande.model.StatutCommande;
import com.restaurant.commande.service.CommandeService;
import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.core.exception.ValidationException;
import java.util.Locale;
import java.util.Set;

public class CommandeHandler {
    record AnnulationRequest(String motif) {}

    public CommandeHandler(Router r, CommandeService service) {
        Set<Role> priseCommande = Set.of(Role.RESPONSABLE, Role.SERVEUR, Role.CAISSIER);

        r.get("/api/commandes", Role.TOUS, c -> {
            StatutCommande statut = parseEnum(StatutCommande.class, c.queryParam("statut"), "Statut");
            ModeConsommation mode = parseEnum(ModeConsommation.class, c.queryParam("mode"), "Mode de consommation");
            int page = parseInt(c.queryParam("page"), 1, 1, 100000, "page");
            int taille = parseInt(c.queryParam("taille"), 20, 1, 100, "taille");
            c.json(service.lister(statut, mode, page, taille));
        });

        r.get("/api/commandes/{id}", Role.TOUS, c ->
                c.json(service.getById(c.pathLong("id"))));

        r.post("/api/commandes", priseCommande, c -> {
            CommandeRequest req = c.body(CommandeRequest.class);
            req.validate();
            c.status(201).json(service.creer(req, c.currentUser().id()));
        });

        r.patch("/api/commandes/{id}/statut", Role.TOUS, c -> {
            StatutCommandeRequest req = c.body(StatutCommandeRequest.class);
            req.validate();
            c.json(service.changerStatut(c.pathLong("id"), req, c.currentUser().id()));
        });

        r.post("/api/commandes/{id}/annuler", priseCommande, c -> {
            AnnulationRequest req = c.body(AnnulationRequest.class);
            c.json(service.annuler(c.pathLong("id"), req.motif(), c.currentUser().id()));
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
