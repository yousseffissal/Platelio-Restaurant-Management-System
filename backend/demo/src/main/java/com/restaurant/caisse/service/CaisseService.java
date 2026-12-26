package com.restaurant.caisse.service;

import com.restaurant.caisse.dao.CaisseDao;
import com.restaurant.caisse.dto.CaisseDtos.*;
import com.restaurant.commande.dao.CommandeDao;
import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.commande.model.StatutCommande;
import com.restaurant.commande.service.CommandeService;
import com.restaurant.core.*;
import com.restaurant.core.exception.*;
import com.restaurant.personnel.service.JournalService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;
import java.sql.SQLException;
import java.util.function.Supplier;
import java.util.*;

public final class CaisseService {
    private final Database db;
    private final CaisseDao dao;
    private final CommandeDao commandes;
    private final CommandeService service;
    private final JournalService journal;
    private final Clock clock;

    public CaisseService(Database db, CaisseDao dao, CommandeDao commandes, CommandeService service,
                         JournalService journal, Clock clock) {
        this.db = db; this.dao = dao; this.commandes = commandes; this.service = service;
        this.journal = journal; this.clock = clock;
    }

    public List<LivreurDue> livreurs() { return dao.livreurs(); }
    public Remise remise(long livreur) {
        var lignes = dao.commandesLivreur(livreur, false);
        return new Remise(livreur, lignes, total(lignes));
    }

    public Recu encaisserCommande(long id, MontantRequest req, AuthUser auteur) {
        verifierCaissier(auteur);
        BigDecimal recu = montant(req.montantRecu());
        return transactionEncaissement(() -> {
            var c = commandes.lockById(id).orElseThrow(() -> new NotFoundException("Commande introuvable"));
            if (c.statut() != StatutCommande.SERVIE || c.modeConsommation() == ModeConsommation.LIVRAISON)
                throw new BusinessException("Seule une commande remise au client peut être encaissée individuellement");
            return enregistrer(List.of(new CommandeDue(c.id(), c.numeroUnique(), c.dateCreation(),
                    null, c.modeConsommation().name(), c.montantTotal())), recu, null, auteur);
        });
    }

    public Recu encaisserLivreur(long livreur, RemiseRequest req, AuthUser auteur) {
        verifierCaissier(auteur);
        BigDecimal recu = montant(req.montantRecu());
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
            return enregistrer(lignes, recu, livreur, auteur);
        });
    }

    private Recu transactionEncaissement(Supplier<Recu> action) {
        try { return db.inTransaction(action); }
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

    private Recu enregistrer(List<CommandeDue> lignes, BigDecimal recu, Long livreur, AuthUser auteur) {
        if (lignes.isEmpty()) throw new BusinessException("Aucune commande à encaisser");
        for (var c : lignes) montant(c.montant());
        BigDecimal attendu = total(lignes);
        if (attendu.compareTo(recu) != 0)
            throw new BusinessException("Montant reçu différent du total dû : " + attendu.toPlainString() + " MAD");
        LocalDateTime date = LocalDateTime.now(clock);
        LocalDate jour = date.toLocalDate();
        long id = dao.creerRecu(jour, date, auteur.id(), livreur, recu);
        // La PK sur commande_id interdit également un double encaissement en base.
        for (var c : lignes) {
            dao.ajouterCommande(id, c);
            service.cloturerEncaissee(c.id(), id, auteur);
        }
        journal.enregistrer(auteur.id(), "CAISSE_ENCAISSEMENT",
                "Reçu #" + id + " | " + lignes.size() + " commande(s) | " + recu.toPlainString()
                        + " MAD | " + jour + (livreur == null ? "" : " | Livreur #" + livreur));
        return new Recu(id, jour, date, lignes.size(), recu);
    }

    private static BigDecimal total(List<CommandeDue> lignes) {
        return lignes.stream().map(CommandeDue::montant).reduce(BigDecimal.ZERO, BigDecimal::add);
    }
    private static BigDecimal montant(BigDecimal montant) {
        if (montant == null || montant.signum() < 0
                || montant.compareTo(new BigDecimal("9999999999999999.99")) > 0)
            throw new ValidationException("Montant reçu invalide");
        try { return montant.setScale(2, RoundingMode.UNNECESSARY); }
        catch (ArithmeticException e) { throw new ValidationException("Deux décimales maximum"); }
    }
    private static void verifierCaissier(AuthUser auteur) {
        if (auteur.role() != Role.CAISSIER) throw new ForbiddenException("Encaissement réservé au caissier");
    }
    public LocalDate aujourdHui() { return LocalDate.now(clock); }
    public PageResult<Jour> jours(int page, int taille) {
        return db.inTransaction(() -> dao.jours(page, taille));
    }
    public DetailJour detailJour(LocalDate date, int page, int taille) {
        return db.inTransaction(() -> new DetailJour(dao.jour(date), dao.detailJour(date, page, taille)));
    }
}
