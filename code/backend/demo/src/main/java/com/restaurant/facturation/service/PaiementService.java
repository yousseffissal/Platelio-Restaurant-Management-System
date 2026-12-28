package com.restaurant.facturation.service;

import com.restaurant.caisse.dao.CaisseDao;
import com.restaurant.caisse.dto.CaisseDtos.CommandeDue;
import com.restaurant.commande.dao.CommandeDao;
import com.restaurant.commande.model.Commande;
import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.commande.model.StatutCommande;
import com.restaurant.commande.service.CommandeService;
import com.restaurant.core.AuthUser;
import com.restaurant.core.Role;
import com.restaurant.core.exception.ForbiddenException;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.core.Database;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.facturation.dao.FactureDao;
import com.restaurant.facturation.dao.PaiementDao;
import com.restaurant.facturation.dto.FactureDetailDto;
import com.restaurant.facturation.dto.PaiementRequest;
import com.restaurant.facturation.dto.RemboursementRequest;
import com.restaurant.facturation.model.Facture;
import com.restaurant.facturation.model.Paiement;
import com.restaurant.facturation.model.StatutFacture;
import com.restaurant.facturation.model.StatutPaiement;
import com.restaurant.livraison.dao.LivraisonDao;
import com.restaurant.personnel.service.JournalService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** Applique les règles d’encaissement et de paiement des factures. */
public class PaiementService {
    private final FactureDao factures;
    private final PaiementDao paiements;
    private final FactureService factureService;
    private final CommandeDao commandes;
    private final CommandeService commandeService;
    private final CaisseDao caisse;
    private final Database db;
    private final JournalService journal;
    private final Clock clock;

    public PaiementService(
            FactureDao factures,
            PaiementDao paiements,
            FactureService factureService,
            CommandeDao commandes,
            CommandeService commandeService,
            CaisseDao caisse,
            Database db,
            JournalService journal,
            Clock clock
    ) {
        this.factures = factures;
        this.paiements = paiements;
        this.factureService = factureService;
        this.commandes = commandes;
        this.commandeService = commandeService;
        this.caisse = caisse;
        this.db = db;
        this.journal = journal;
        this.clock = clock;
    }

    public FactureDetailDto encaisser(long factureId, PaiementRequest r, AuthUser auteur) {
        if (auteur.role() != Role.CAISSIER) throw new ForbiddenException("Encaissement réservé au caissier");
        r.validate();
        long commandeId = factures.findById(factureId)
                .orElseThrow(() -> new NotFoundException("Facture introuvable")).commandeId();
        return db.inTransaction(() -> {
            Commande commande = commandes.lockById(commandeId)
                    .orElseThrow(() -> new NotFoundException("Commande introuvable"));
            boolean cloturee = commande.statut() == StatutCommande.TERMINEE;
            if (commande.statut() == StatutCommande.ANNULEE)
                throw new BusinessException("Commande annulée");
            if (cloturee && !caisse.existePourCommande(commandeId))
                throw new BusinessException("Commande historique sans reçu : aucun encaissement automatique");
            if (!cloturee && commande.modeConsommation() == ModeConsommation.LIVRAISON)
                throw new BusinessException("Utilisez la remise groupée du livreur dans la caisse");
            if (!cloturee && commande.statut() != StatutCommande.SERVIE)
                throw new BusinessException("La commande doit être remise au client avant tout encaissement");
            Facture f = factures.lockById(factureId)
                    .orElseThrow(() -> new NotFoundException("Facture introuvable"));

            if (f.statut() == StatutFacture.ANNULEE || f.statut() == StatutFacture.REMBOURSEE) {
                throw new BusinessException("Impossible d'encaisser une facture " + f.statut());
            }
            if (f.estSoldee() || f.statut() == StatutFacture.PAYEE) {
                throw new BusinessException("Facture déjà intégralement payée");
            }
            BigDecimal montant = montantExact(r.montant());
            BigDecimal reste = f.getResteAPayer();
            if (montant.compareTo(reste) > 0) {
                throw new BusinessException("Montant supérieur au reste à payer (" + reste.toPlainString() + " MAD)");
            }

            PaiementRequest normalise = new PaiementRequest(commande.clientId(), montant, r.modePaiement(),
                    r.referenceTransaction());
            long paiementId = paiements.creer(factureId, auteur.id(), normalise);

            BigDecimal nouveauPaye = f.montantPaye().add(montant).setScale(2, RoundingMode.HALF_UP);
            boolean soldee = nouveauPaye.compareTo(f.montantNetAPayer()) >= 0;
            StatutFacture nouveauStatut = soldee ? StatutFacture.PAYEE : StatutFacture.PARTIELLEMENT_PAYEE;

            factures.majPaiement(factureId, nouveauPaye, nouveauStatut);

            // Synchronisation avec la caisse dans la même transaction :
            // - si un reçu existe déjà, on ajoute un mouvement daté sans modifier le reçu ;
            // - sinon, dès que la facture est soldée et la commande éligible, on crée le reçu et on clôture.
            if (caisse.existePourCommande(f.commandeId())) {
                caisse.ajouterAjustement(f.commandeId(), paiementId, auteur.id(), LocalDateTime.now(clock),
                        montant, r.modePaiement().name(), "REENCAISSEMENT");
            } else if (soldee) {
                synchroniserCaisseEtCloturer(f, r.modePaiement().name(), auteur);
            }

            journal.enregistrer(
                    auteur.id(),
                    "CAISSE_PAIEMENT_ENCAISSE",
                    "Facture " + f.numeroFacture() + " | Paiement #" + paiementId + " | "
                            + montant.toPlainString() + " MAD (" + r.modePaiement() + ")"
            );
            return factureService.getById(factureId);
        });
    }

    private static BigDecimal montantExact(BigDecimal valeur) {
        try {
            BigDecimal m = valeur.setScale(2, RoundingMode.UNNECESSARY);
            if (m.signum() <= 0 || m.compareTo(new BigDecimal("9999999999.99")) > 0)
                throw new ValidationException("Montant invalide");
            return m;
        } catch (ArithmeticException ex) {
            throw new ValidationException("Deux décimales maximum");
        }
    }

    private void synchroniserCaisseEtCloturer(Facture f, String modePaiement, AuthUser auteur) {
        Commande c = commandes.lockById(f.commandeId()).orElse(null);
        if (c == null) {
            return;
        }
        boolean eligible = c.modeConsommation() == ModeConsommation.LIVRAISON
                ? c.statut() == StatutCommande.LIVREE
                : c.statut() == StatutCommande.SERVIE;
        if (!eligible) {
            return;
        }
        Long livreurId = c.modeConsommation() == ModeConsommation.LIVRAISON
                ? new LivraisonDao(db).findByCommandeId(c.id()).map(l -> l.employeId()).orElse(null)
                : null;
        LocalDateTime maintenant = LocalDateTime.now(clock);
        LocalDate jour = maintenant.toLocalDate();
        BigDecimal totalNet = f.montantNetAPayer().setScale(2, RoundingMode.HALF_UP);
        long recuId = caisse.creerRecu(jour, maintenant, auteur.id(), livreurId, totalNet, modePaiement);
        caisse.ajouterCommande(recuId, new CommandeDue(
                c.id(), c.numeroUnique(), c.dateCreation(), null, c.modeConsommation().name(), totalNet
        ));
        commandeService.cloturerEncaissee(c.id(), recuId, auteur);
        journal.enregistrer(
                auteur.id(),
                "CAISSE_ENCAISSEMENT",
                "Reçu #" + recuId + " | Commande " + c.numeroUnique() + " | "
                        + totalNet.toPlainString() + " MAD | " + modePaiement + " | " + jour
        );
    }

    public FactureDetailDto rembourser(long paiementId, RemboursementRequest r, AuthUser caissier) {
        if (caissier.role() != Role.CAISSIER) throw new ForbiddenException("Remboursement réservé au caissier");
        r.validate();
        long responsableId = new com.restaurant.core.RestaurantSettings(db).autoriser(caissier.id(), r.matriculeResponsable(),
                r.motDePasseResponsable(), r.codeAutorisation());
        Paiement initial = paiements.findById(paiementId)
                .orElseThrow(() -> new NotFoundException("Paiement introuvable"));
        long commandeId = factures.findById(initial.factureId())
                .orElseThrow(() -> new NotFoundException("Facture introuvable")).commandeId();
        return db.inTransaction(() -> {
            Commande commande = commandes.lockById(commandeId).orElseThrow(() -> new NotFoundException("Commande introuvable"));
            Facture f = factures.lockById(initial.factureId())
                    .orElseThrow(() -> new NotFoundException("Facture introuvable"));
            Paiement p = paiements.lockById(paiementId)
                    .orElseThrow(() -> new NotFoundException("Paiement introuvable"));

            if (p.statut() == StatutPaiement.ECHOUE || p.statut() == StatutPaiement.REMBOURSE
                    || p.statut() == StatutPaiement.EN_ATTENTE) {
                throw new BusinessException("Ce paiement ne peut plus être remboursé");
            }
            BigDecimal montant = montantExact(r.montant());
            BigDecimal remboursable = p.montant().subtract(p.montantRembourse());
            if (montant.compareTo(remboursable) > 0) {
                throw new BusinessException("Montant remboursable maximum : " + remboursable.toPlainString() + " MAD");
            }

            BigDecimal totalRembourse = p.montantRembourse().add(montant).setScale(2, RoundingMode.HALF_UP);
            StatutPaiement statutPaiement = totalRembourse.compareTo(p.montant()) >= 0
                    ? StatutPaiement.REMBOURSE
                    : StatutPaiement.PARTIELLEMENT_REMBOURSE;

            paiements.enregistrerRemboursement(paiementId, totalRembourse, statutPaiement, r.motif().trim());

            BigDecimal nouveauPaye = f.montantPaye().subtract(montant).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            StatutFacture statutFacture = nouveauPaye.compareTo(BigDecimal.ZERO) == 0
                    ? StatutFacture.REMBOURSEE
                    : StatutFacture.PARTIELLEMENT_PAYEE;

            factures.majPaiement(f.id(), nouveauPaye, statutFacture);

            // Répercute le remboursement sur la caisse pour garder la rentabilité exacte.
            if (!caisse.existePourCommande(f.commandeId()) || commande.statut() != StatutCommande.TERMINEE) throw new BusinessException("Clôturez la commande avant remboursement");
            caisse.ajouterAjustement(f.commandeId(), paiementId, caissier.id(),
                        LocalDateTime.now(clock), montant.negate(), p.modePaiement().name(), "REMBOURSEMENT");

            Long serveurId = commande.modeConsommation() == ModeConsommation.SUR_PLACE && commande.employeId() != null ? db.withConnection(conn -> {
                try (var query = conn.prepareStatement("SELECT id FROM employe WHERE id=? AND role='SERVEUR'")) {
                    query.setLong(1, commande.employeId());
                    try (var rs = query.executeQuery()) {
                        return rs.next() ? rs.getLong(1) : null;
                    }
                }
            }) : null;
            db.withConnection(conn -> {
                try (var ps = conn.prepareStatement("INSERT INTO autorisation_remboursement(paiement_id,commande_id,caissier_id,responsable_id,serveur_id,montant,motif) VALUES(?,?,?,?,?,?,?)")) {
                    ps.setLong(1, paiementId);
                    ps.setLong(2, commandeId);
                    ps.setLong(3, caissier.id());
                    ps.setLong(4, responsableId);
                    ps.setObject(5, serveurId);
                    ps.setBigDecimal(6, montant.negate());
                    ps.setString(7, r.motif().trim());
                    ps.executeUpdate();
                    return null;
                }
            });
            journal.enregistrer(
                    caissier.id(),
                    "CAISSE_PAIEMENT_REMBOURSE",
                    "Facture " + f.numeroFacture() + " | Paiement #" + paiementId
                            + " | Responsable #" + responsableId + " | Serveur #" + serveurId + " | -" + montant.toPlainString() + " MAD | Motif : " + r.motif()
                    .trim()
            );
            return factureService.getById(f.id());
        });
    }
}
