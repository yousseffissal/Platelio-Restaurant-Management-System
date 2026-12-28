package com.restaurant.commande.handler;

import com.restaurant.commande.dto.CommandeClientRequest;
import com.restaurant.commande.service.CommandePortailService;
import com.restaurant.commande.service.CommandeService;
import com.restaurant.core.*;
import com.restaurant.core.exception.ValidationException;
import java.util.Set;

/** Expose les routes de commande du portail client. */
public class CommandePortailHandler {
    public CommandePortailHandler(Router r, CommandeService commandes, CommandePortailService portail) {
        r.post("/api/client/commandes", Role.CLIENT, c -> c.noStore().status(201)
                .json(portail.envoyer(c.body(CommandeClientRequest.class), c.currentUser())));
        r.get("/api/client/commandes", Role.CLIENT, c -> {
            var liste = commandes.listerVisible(null, null, page(c.queryParam("page"), 1, 100000),
                    page(c.queryParam("taille"), 20, 100), c.currentUser());
            // Le client reçoit uniquement ses commandes, sans identifiants RH.
            c.noStore().json(new PageResult<>(liste.elements().stream().map(x -> new Resume(
                    x.id(), x.numeroUnique(), x.dateCreation(), x.modeConsommation(), x.statut(), x.montantTotal()
            )).toList(), liste.page(), liste.taille(), liste.total()));
        });
        r.get("/api/client/commandes/{id}", Role.CLIENT,
                c -> c.noStore().json(portail.suivi(c.pathLong("id"), c.currentUser())));
        r.get("/api/commandes/{id}/suivi", Set.of(Role.RESPONSABLE, Role.CAISSIER, Role.SERVEUR, Role.CUISINIER,
                Role.LIVREUR),
                c -> c.noStore().json(portail.suivi(c.pathLong("id"), c.currentUser())));
    }

    record Resume(long id, String numeroUnique, java.time.LocalDateTime dateCreation,
            com.restaurant.commande.model.ModeConsommation modeConsommation,
            com.restaurant.commande.model.StatutCommande statut, java.math.BigDecimal montantTotal) {}

    private int page(String raw, int defaut, int max) {
        if (raw == null || raw.isBlank()) return defaut;
        try {
            int value = Integer.parseInt(raw);
            if (value < 1 || value > max) throw new NumberFormatException();
            return value;
        } catch (NumberFormatException e) {
            throw new ValidationException("Pagination invalide");
        }
    }
}
