package com.restaurant.commande.service;

import com.restaurant.catalogue.service.CatalogueService;
import com.restaurant.commande.dao.CommandeDao;
import com.restaurant.commande.dto.*;
import com.restaurant.commande.model.*;
import com.restaurant.core.*;
import com.restaurant.core.exception.*;
import com.restaurant.livraison.dao.LivraisonDao;
import com.restaurant.livraison.dto.LivraisonRequest;
import java.math.BigDecimal;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.*;

/** Adapte les commandes au parcours de commande du client. */
public class CommandePortailService {
    private final Database db;
    private final CommandeDao dao;
    private final CommandeService commandes;
    private final CatalogueService catalogue;
    private final LivraisonDao livraisons;

    public CommandePortailService(Database db, CommandeService commandes, CatalogueService catalogue) {
        this.db = db;
        this.dao = new CommandeDao(db);
        this.commandes = commandes;
        this.catalogue = catalogue;
        this.livraisons = new LivraisonDao(db);
    }

    public CommandeSuiviDto envoyer(CommandeClientRequest r, AuthUser client) {
        UUID tentative = r.verifier();
        // Référence stable par compte et tentative, sans colonne supplémentaire.
        UUID scoped = UUID.nameUUIDFromBytes((client.id() + ":" + tentative).getBytes(StandardCharsets.UTF_8));
        byte[] raw = ByteBuffer.allocate(16).putLong(scoped.getMostSignificantBits()).putLong(scoped.getLeastSignificantBits())
                .array();
        String numero = "WEB-" + Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        return db.inTransaction(() -> {
            // Sérialise les envois du même compte : un nouvel essai réseau ne crée pas de doublon.
            db.withConnection(c -> {
                try (var ps = c.prepareStatement("SELECT id FROM compte_client WHERE id = ? AND actif = TRUE FOR UPDATE")) {
                    ps.setLong(1, client.id());
                    try (var rs = ps.executeQuery()) {
                        if (!rs.next()) throw new UnauthorizedException("Compte client indisponible");
                    }
                }
                return null;
            });
            var deja = dao.findByNumero(numero);
            if (deja.isPresent()) return suivi(deja.get().id(), client);

            if (r.modeConsommation() == ModeConsommation.LIVRAISON)
                new LivraisonRequest(1L, null, r.adresseLivraison(), r.telephoneContact(), r.instructionsClient()).validate();

            BigDecimal frais = r.modeConsommation() == ModeConsommation.LIVRAISON ? new RestaurantSettings(db).lire().fraisLivraison() : BigDecimal.ZERO;
            if (r.modeConsommation() == ModeConsommation.LIVRAISON && (r.fraisLivraisonAttendus() == null || frais.compareTo(r.fraisLivraisonAttendus()) != 0)) throw new BusinessException("Le tarif de livraison a changé. Actualisez le panier.");
            List<LigneCommandeRequest> lignes = new ArrayList<>();
            int estimation = 0;
            for (var a : r.articles().stream().sorted(Comparator.comparing(CommandeClientRequest.Article::produitId)).toList()) {
                var p = catalogue.verifierPourCommande(a.produitId(), a.quantite(), a.prixAttendu());
                estimation = Math.max(estimation, p.tempsPreparationEstimeMin());
                lignes.add(new LigneCommandeRequest(p.id(), null, a.quantite(), p.prixPourQuantite(a.quantite()),
                        null, a.ingredientsExclus()));
            }
            // Aucun paiement en ligne ni tarif de livraison inventé : frais à zéro pour cette version.
            var req = new CommandeRequest(r.modeConsommation(), frais, estimation,
                    client.id(), null, null, lignes);
            req.validate();
            var detail = commandes.creerAvecNumero(req, null, numero);
            if (r.modeConsommation() == ModeConsommation.LIVRAISON) {
                var livraison = new LivraisonRequest(detail.commande().id(), null, r.adresseLivraison(),
                        r.telephoneContact(), r.instructionsClient());
                livraison.validate();
                livraisons.creer(livraison);
            }
            return suivi(detail.commande().id(), client);
        });
    }

    public CommandeSuiviDto suivi(long id, AuthUser auteur) {
        return db.inTransaction(() -> {
            var d = commandes.getVisible(id, auteur);
            var c = d.commande();
            boolean contact = auteur.role() == Role.CLIENT || auteur.role() == Role.CAISSIER
                    || auteur.role() == Role.RESPONSABLE || auteur.role() == Role.LIVREUR;
            var l = livraisons.findByCommandeId(id).orElse(null);
            var articles = d.lignes().stream().map(a -> new CommandeSuiviDto.Article(
                    a.produitId(), catalogue.getAdministration(a.produitId()).nom(), a.quantite(),
                    a.prixUnitaireApplique(), a.instructionsParticulieres(), a.statutPreparation())).toList();
            var historique = d.historique().stream().map(h -> new CommandeSuiviDto.Etape(
                    h.dateHeure(), h.nouveauStatut(), auteur.role() == Role.RESPONSABLE || auteur.role() == Role.CAISSIER
                    ? h.descriptionChangement() : null)).toList();
            var livraison = l == null ? null : new CommandeSuiviDto.LivraisonSuivi(l.id(), l.statut(),
                    auteur.role() == Role.RESPONSABLE ? l.employeId() : null,
                    contact ? l.adresseLivraison() : null, contact ? l.telephoneContact() : null,
                    contact ? l.instructionsClient() : null, l.heureRecuperation(), l.heureDepart(), l.heureRemise(),
                    auteur.role() == Role.RESPONSABLE || auteur.role() == Role.LIVREUR || auteur.role() == Role.CAISSIER ? l.motifEchec() : null);
            return new CommandeSuiviDto(c.id(), c.numeroUnique(), c.dateCreation(), c.modeConsommation(),
                    c.statut(), c.montantTotal(), c.fraisLivraison(), c.fraisReservation(), c.estimationPreparationMin(),
                    c.tableId(),
                    articles, historique, livraison);
        });
    }
}
