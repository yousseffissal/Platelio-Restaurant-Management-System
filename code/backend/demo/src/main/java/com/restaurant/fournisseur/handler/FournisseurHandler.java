package com.restaurant.fournisseur.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.fournisseur.dto.CommandeFournisseurRequest;
import com.restaurant.fournisseur.dto.FournisseurDto;
import com.restaurant.fournisseur.dto.FournisseurRequest;
import com.restaurant.fournisseur.dto.ReceptionRequest;
import com.restaurant.fournisseur.dto.StatutRequest;
import com.restaurant.fournisseur.model.StatutCommandeFournisseur;
import com.restaurant.fournisseur.service.CommandeFournisseurService;
import com.restaurant.fournisseur.service.FournisseurService;
import com.restaurant.fournisseur.service.InvitationFournisseurService;
import com.restaurant.fournisseur.dto.ReponseFournisseurRequest;
import java.util.Set;

public class FournisseurHandler {
    public FournisseurHandler(Router r, FournisseurService fournisseurs, CommandeFournisseurService commandes,
            InvitationFournisseurService invitations) {
        Role resp = Role.RESPONSABLE;
        // Les routes publiques ne connaissent qu'un jeton aléatoire, jamais un ID de commande.
        r.post("/api/fournisseurs/reponse/consulter", Role.PUBLIC, c -> {
            var q = c.body(ReponseFournisseurRequest.class);
            c.noStore().json(invitations.consulter(q.token()));
        });
        r.post("/api/fournisseurs/reponse", Role.PUBLIC, c -> {
            var q = c.body(ReponseFournisseurRequest.class);
            c.noStore().json(invitations.repondre(q));
        });
        r.post("/api/commandes-fournisseurs/{id}/envoi", resp, c ->
                c.noStore().json(invitations.envoyer(c.pathLong("id"), c.currentUser().id())));
        r.get("/api/fournisseurs", resp, c -> c.json(fournisseurs.lister().stream().map(FournisseurDto::from).toList()));
        r.post("/api/fournisseurs", resp, c -> {
            FournisseurRequest q = c.body(FournisseurRequest.class);
            q.validate();
            c.status(201).json(FournisseurDto.from(fournisseurs.creer(q)));
        });
        r.put("/api/fournisseurs/{id}", resp, c -> {
            FournisseurRequest q = c.body(FournisseurRequest.class);
            q.validate();
            c.json(FournisseurDto.from(fournisseurs.modifier(c.pathLong("id"), q)));
        });
        r.get("/api/commandes-fournisseurs", resp, c -> {
            StatutCommandeFournisseur statut = null;
            try {
                if (c.queryParam("statut") != null) statut = StatutCommandeFournisseur.valueOf(c.queryParam("statut"));
            }
            catch (IllegalArgumentException e) {
                throw new ValidationException("Statut inconnu");
            }
            Long fournisseurId = null;
            try {
                if (c.queryParam("fournisseurId") != null) fournisseurId = Long.valueOf(c.queryParam("fournisseurId"));
            }
            catch (NumberFormatException e) {
                throw new ValidationException("fournisseurId invalide");
            }
            c.json(commandes.lister(statut, fournisseurId));
        });
        r.post("/api/commandes-fournisseurs", resp, c -> {
            CommandeFournisseurRequest q = c.body(CommandeFournisseurRequest.class);
            q.validate();
            c.status(201).json(commandes.creer(q));
        });
        r.get("/api/commandes-fournisseurs/suggestions", resp, c -> c.json(commandes.suggerer()));
        r.get("/api/commandes-fournisseurs/reference", resp, c -> {
            var ref = c.queryParam("ref");
            c.noStore().json(commandes.lister(null, null).stream().filter(x -> x.reference().equals(ref)).findFirst().orElseThrow(() -> new com.restaurant.core.exception.NotFoundException("Bon introuvable")));
        });
        r.get("/api/commandes-fournisseurs/{id}", resp, c -> c.json(commandes.detail(c.pathLong("id"))));
        r.patch("/api/commandes-fournisseurs/{id}/statut", resp, c -> {
            StatutRequest q = c.body(StatutRequest.class);
            q.validate();
            c.json(commandes.changerStatut(c.pathLong("id"), q.statut()));
        });
        r.post("/api/commandes-fournisseurs/{id}/reception", Set.of(Role.RESPONSABLE, Role.CUISINIER), c -> {
            ReceptionRequest q = c.body(ReceptionRequest.class);
            q.validate();
            c.json(commandes.receptionner(c.pathLong("id"), q));
        });
    }
}
