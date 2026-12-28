package com.restaurant.caisse.service;

import com.restaurant.caisse.dao.CaisseDao;
import com.restaurant.caisse.dto.CaisseDtos.*;
import com.restaurant.commande.dao.CommandeDao;
import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.commande.model.StatutCommande;
import com.restaurant.commande.service.CommandeService;
import com.restaurant.core.*;
import com.restaurant.core.exception.*;
import com.restaurant.facturation.dao.FactureDao;
import com.restaurant.facturation.dao.PaiementDao;
import com.restaurant.facturation.dto.PaiementRequest;
import com.restaurant.facturation.model.Facture;
import com.restaurant.facturation.model.ModePaiement;
import com.restaurant.facturation.model.StatutFacture;
import com.restaurant.facturation.service.FactureService;
import com.restaurant.personnel.service.JournalService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.SQLException;
import java.time.*;
import java.util.*;
import java.util.function.Supplier;

/** Coordonne les opérations financières et les remises de caisse. */
public final class CaisseService {
    private final Database db;
    private final CaisseDao dao;
    private final CommandeDao commandes;
    private final CommandeService service;
    private final FactureDao factures;
    private final FactureService factureService;
    private final PaiementDao paiements;
    private final JournalService journal;
    private final Clock clock;

    public CaisseService(
            Database db,
            CaisseDao dao,
            CommandeDao commandes,
            CommandeService service,
            FactureDao factures,
            FactureService factureService,
            PaiementDao paiements,
            JournalService journal,
            Clock clock
    ) {
        this.db = db;
        this.dao = dao;
        this.commandes = commandes;
        this.service = service;
        this.factures = factures;
        this.factureService = factureService;
        this.paiements = paiements;
        this.journal = journal;
        this.clock = clock;
    }

    public List<LivreurDue> livreurs() {
        return dao.livreurs();
    }

    public Remise remise(long livreur) {
        var lignes = dao.commandesLivreur(livreur, false);
        return new Remise(livreur, lignes, total(lignes));
    }

    public Recu encaisserCommande(long id, MontantRequest req, AuthUser auteur) {
        verifierCaissier(auteur);
        BigDecimal recu = montant(req.montantRecu());
        ModePaiement mode = normaliserMode(req.modePaiement());
        String reference = normaliserReference(req.referenceTransaction());
        return transactionEncaissement(() -> {
            var c = commandes.lockById(id).orElseThrow(() -> new NotFoundException("Commande introuvable"));
            if (c.statut() != StatutCommande.SERVIE || c.modeConsommation() == ModeConsommation.LIVRAISON)
                throw new BusinessException("Seule une commande remise au client peut être encaissée individuellement");
            Facture f = factureService.assurerPourCommandeVerrouillee(c.id());
            if (f.statut() == StatutFacture.ANNULEE || f.statut() == StatutFacture.REMBOURSEE)
                throw new BusinessException("Impossible d'encaisser une facture " + f.statut());
            return enregistrer(
                    List.of(new CommandeDue(c.id(), c.numeroUnique(), c.dateCreation(),
                            null, c.modeConsommation().name(), f.getResteAPayer())),
                    Map.of(c.id(), f),
                    recu,
                    null,
                    mode,
                    reference,
                    auteur
            );
        });
    }

    public Recu encaisserLivreur(long livreur, RemiseRequest req, AuthUser auteur) {
        verifierCaissier(auteur);
        BigDecimal recu = montant(req.montantRecu());
        ModePaiement mode = normaliserMode(req.modePaiement());
        String reference = normaliserReference(req.referenceTransaction());
        if (livreur <= 0 || req.commandeIds() == null || req.commandeIds().isEmpty()
                || req.commandeIds().stream().anyMatch(id -> id == null || id <= 0))
            throw new ValidationException("Liste de commandes obligatoire");
        Set<Long> attendues = new HashSet<>(req.commandeIds());
        if (attendues.size() != req.commandeIds().size()) throw new ValidationException("Commandes en double");
        return transactionEncaissement(() -> {
            // Lecture verrouillante (pas une lecture du snapshot MVCC).
            // Toutes les commandes encore LIVREE de ce livreur, y compris les jours précédents.
            var lignes = dao.commandesLivreur(livreur, true);
            Set<Long> actuelles = new HashSet<>();
            lignes.forEach(c -> actuelles.add(c.id()));
            if (!actuelles.equals(attendues))
                throw new BusinessException("La liste des livraisons a changé. Actualisez et vérifiez le montant.");
            Map<Long, Facture> facturesMap = new HashMap<>();
            List<CommandeDue> ajustees = new ArrayList<>(lignes.size());
            for (var c : lignes) {
                Facture f = factureService.assurerPourCommandeVerrouillee(c.id());
                if (f.statut() == StatutFacture.ANNULEE || f.statut() == StatutFacture.REMBOURSEE)
                    throw new BusinessException("Impossible d'encaisser une commande dont la facture est " + f.statut() + " : " + c.numero());
                facturesMap.put(c.id(), f);
                ajustees.add(new CommandeDue(c.id(), c.numero(), c.dateCreation(),
                        c.heureRemise(), c.mode(), f.getResteAPayer()));
            }
            return enregistrer(ajustees, facturesMap, recu, livreur, mode, reference, auteur);
        });
    }

    private Recu transactionEncaissement(Supplier<Recu> action) {
        try {
            return db.inTransaction(action);
        }
        catch (DataAccessException e) {
            if (e.getCause() instanceof SQLException sql) {
                String state = sql.getSQLState();
                if ((state != null && state.startsWith("40")) ||
                        sql.getErrorCode() == 1205 || sql.getErrorCode() == 1213 ||
                        sql.getErrorCode() == 1062 || "23505".equals(state))
                    throw new BusinessException("Encaissement concurrent ou déjà enregistré. Actualisez avant de recommencer.");
            }
            throw e;
        }
    }

    private Recu enregistrer(
            List<CommandeDue> lignes,
            Map<Long, Facture> facturesParCommande,
            BigDecimal recu,
            Long livreur,
            ModePaiement mode,
            String reference,
            AuthUser auteur
    ) {
        if (lignes.isEmpty()) throw new BusinessException("Aucune commande à encaisser");
        for (var c : lignes) montant(c.montant());
        BigDecimal attendu = total(lignes);
        if (attendu.compareTo(recu) != 0)
            throw new BusinessException("Montant reçu différent du total dû : " + attendu.toPlainString() + " MAD");

        // Total net réel des factures (inclut d'éventuels paiements partiels/anticipés déjà validés).
        BigDecimal totalNet = facturesParCommande.values().stream()
                .map(Facture::montantNetAPayer)
                .map(v -> v.setScale(2, RoundingMode.HALF_UP))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        LocalDateTime date = LocalDateTime.now(clock);
        LocalDate jour = date.toLocalDate();
        long id = dao.creerRecu(jour, date, auteur.id(), livreur, totalNet, mode.name());

        // La PK sur commande_id interdit également un double encaissement en base.
        for (var c : lignes) {
            Facture f = facturesParCommande.get(c.id());
            BigDecimal reste = f.getResteAPayer().setScale(2, RoundingMode.HALF_UP);
            BigDecimal net = f.montantNetAPayer().setScale(2, RoundingMode.HALF_UP);

            if (reste.signum() > 0) {
                Long clientId = commandes.findById(c.id()).map(cmd -> cmd.clientId()).orElse(null);
                paiements.creer(f.id(), auteur.id(), new PaiementRequest(clientId, reste, mode, reference));
            }
            factures.majPaiement(f.id(), net, StatutFacture.PAYEE);

            dao.ajouterCommande(id, new CommandeDue(c.id(), c.numero(), c.dateCreation(),
                    c.heureRemise(), c.mode(), net));
            service.cloturerEncaissee(c.id(), id, auteur);
        }

        journal.enregistrer(auteur.id(), "CAISSE_ENCAISSEMENT",
                "Reçu #" + id + " | " + lignes.size() + " commande(s) | " + totalNet.toPlainString()
                        + " MAD | " + mode.name() + " | " + jour
                        + (livreur == null ? "" : " | Livreur #" + livreur));
        return new Recu(id, jour, date, lignes.size(), totalNet);
    }

    private static ModePaiement normaliserMode(ModePaiement mode) {
        return mode == null ? ModePaiement.ESPECES : mode;
    }

    private static String normaliserReference(String reference) {
        if (reference == null || reference.isBlank()) return null;
        String trimmed = reference.trim();
        if (trimmed.length() > 80) throw new ValidationException("Référence : 80 caractères maximum");
        return trimmed;
    }

    private static BigDecimal total(List<CommandeDue> lignes) {
        return lignes.stream().map(CommandeDue::montant).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static BigDecimal montant(BigDecimal montant) {
        if (montant == null || montant.signum() < 0
                || montant.compareTo(new BigDecimal("9999999999999999.99")) > 0)
            throw new ValidationException("Montant reçu invalide");
        try {
            return montant.setScale(2, RoundingMode.UNNECESSARY);
        }
        catch (ArithmeticException e) {
            throw new ValidationException("Deux décimales maximum");
        }
    }

    private static void verifierCaissier(AuthUser auteur) {
        if (auteur.role() != Role.CAISSIER) throw new ForbiddenException("Encaissement réservé au caissier");
    }

    public LocalDate aujourdHui() {
        return LocalDate.now(clock);
    }

    public PageResult<Jour> jours(int page, int taille) {
        return db.inTransaction(() -> dao.jours(page, taille));
    }

    public DetailJour detailJour(LocalDate date, int page, int taille) {
        return db.inTransaction(() -> new DetailJour(dao.jour(date), dao.detailJour(date, page, taille)));
    }
}
