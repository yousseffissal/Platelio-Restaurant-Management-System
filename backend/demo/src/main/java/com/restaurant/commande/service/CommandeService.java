package com.restaurant.commande.service;

import com.restaurant.commande.dao.CommandeDao;
import com.restaurant.commande.dao.HistoriqueCommandeDao;
import com.restaurant.commande.dao.LigneCommandeDao;
import com.restaurant.commande.dto.CommandeDetailDto;
import com.restaurant.commande.dto.CommandeRequest;
import com.restaurant.commande.dto.LigneCommandeRequest;
import com.restaurant.commande.dto.StatutCommandeRequest;
import com.restaurant.commande.event.CommandeAnnuleeEvent;
import com.restaurant.commande.event.CommandeCreeeEvent;
import com.restaurant.commande.event.CommandeStatutChangeEvent;
import com.restaurant.commande.model.Commande;
import com.restaurant.commande.model.LigneCommande;
import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.commande.model.StatutCommande;
import com.restaurant.core.Database;
import com.restaurant.core.EventBus;
import com.restaurant.core.PageResult;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.core.exception.ValidationException;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

public class CommandeService {
    private static final DateTimeFormatter FORMAT_NUMERO = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private final CommandeDao commandes;
    private final LigneCommandeDao lignes;
    private final HistoriqueCommandeDao historique;
    private final Database db;
    private final EventBus eventBus;

    public CommandeService(
            CommandeDao commandes,
            LigneCommandeDao lignes,
            HistoriqueCommandeDao historique,
            Database db,
            EventBus eventBus
    ) {
        this.commandes = commandes;
        this.lignes = lignes;
        this.historique = historique;
        this.db = db;
        this.eventBus = eventBus;
    }

    public CommandeDetailDto getById(long id) {
        Commande c = commandes.findById(id)
                .orElseThrow(() -> new NotFoundException("Commande introuvable"));
        return new CommandeDetailDto(c, lignes.findByCommandeId(id), historique.findByCommandeId(id));
    }

    public PageResult<Commande> lister(StatutCommande statut, ModeConsommation mode, int page, int taille) {
        var elements = commandes.lister(statut, mode, taille, (page - 1) * taille);
        return new PageResult<>(elements, page, taille, commandes.compter(statut, mode));
    }

    public CommandeDetailDto creer(CommandeRequest r, Long employeId) {
        if (employeId == null && r.clientId() == null) {
            throw new ValidationException("Employé ou client obligatoire");
        }
        return db.inTransaction(() -> {
            String numeroUnique = genererNumero();
            verifierProduits(r);
            BigDecimal montantTotal = calculerTotal(r);

            long id = commandes.creer(numeroUnique, r, montantTotal, employeId);
            for (LigneCommandeRequest ligne : r.lignes()) {
                lignes.creer(id, ligne);
            }
            historique.creer(id, employeId, null, StatutCommande.EN_ATTENTE, "Création de la commande");

            Commande creee = commandes.findById(id).orElseThrow();
            List<LigneCommande> lignesCreees = lignes.findByCommandeId(id);

            eventBus.publish(new CommandeCreeeEvent(
                    id,
                    creee.numeroUnique(),
                    creee.modeConsommation(),
                    creee.clientId(),
                    creee.tableId(),
                    employeId,
                    creee.montantTotal(),
                    lignesCreees
            ));

            return new CommandeDetailDto(creee, lignesCreees, historique.findByCommandeId(id));
        });
    }

    public CommandeDetailDto changerStatut(long id, StatutCommandeRequest r, Long employeId) {
        return db.inTransaction(() -> {
            Commande c = commandes.lockById(id)
                    .orElseThrow(() -> new NotFoundException("Commande introuvable"));

            if (!c.statut().peutPasserA(r.statut())) {
                throw new BusinessException("Transition de statut impossible : " + c.statut() + " -> " + r.statut());
            }

            commandes.changerStatut(id, r.statut());
            historique.creer(id, employeId, c.statut(), r.statut(), r.descriptionChangement());

            eventBus.publish(new CommandeStatutChangeEvent(
                    id,
                    c.numeroUnique(),
                    c.modeConsommation(),
                    c.statut(),
                    r.statut(),
                    c.clientId(),
                    employeId
            ));

            if (r.statut() == StatutCommande.ANNULEE) {
                lignes.annulerEnAttente(id);
                eventBus.publish(new CommandeAnnuleeEvent(
                        id,
                        c.numeroUnique(),
                        c.statut(),
                        employeId,
                        r.descriptionChangement(),
                        lignes.findByCommandeId(id)
                ));
            }

            return getById(id);
        });
    }

    public CommandeDetailDto annuler(long id, String motif, Long employeId) {
        String description = (motif == null || motif.isBlank()) ? "Annulation de la commande" : motif;
        var req = new StatutCommandeRequest(StatutCommande.ANNULEE, description);
        req.validate();
        return changerStatut(id, req, employeId);
    }

    /** Le prix envoyé par le frontend doit correspondre au prix catalogue. */
    private void verifierProduits(CommandeRequest r) {
        db.withConnection(c -> {
            try (var ps = c.prepareStatement(
                    "SELECT prix_unitaire, disponible_manuellement FROM produit WHERE id = ?")) {
                for (LigneCommandeRequest ligne : r.lignes()) {
                    ps.setLong(1, ligne.produitId());
                    try (var rs = ps.executeQuery()) {
                        if (!rs.next())
                            throw new ValidationException("Produit introuvable : " + ligne.produitId());
                        if (!rs.getBoolean("disponible_manuellement"))
                            throw new BusinessException("Produit indisponible : " + ligne.produitId());
                        if (rs.getBigDecimal("prix_unitaire").compareTo(ligne.prixUnitaireApplique()) != 0)
                            throw new BusinessException("Prix du produit modifié : " + ligne.produitId());
                    }
                }
            }
            return null;
        });
    }

    private static BigDecimal calculerTotal(CommandeRequest r) {
        BigDecimal sousTotal = BigDecimal.ZERO;
        for (LigneCommandeRequest l : r.lignes()) {
            sousTotal = sousTotal.add(
                    l.prixUnitaireApplique().multiply(BigDecimal.valueOf(l.quantite()))
            );
        }
        return sousTotal.add(r.fraisLivraisonOuZero());
    }

    private static String genererNumero() {
        String horodatage = LocalDateTime.now().format(FORMAT_NUMERO);
        String suffixe = UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
        return "CMD-" + horodatage + "-" + suffixe;
    }
}