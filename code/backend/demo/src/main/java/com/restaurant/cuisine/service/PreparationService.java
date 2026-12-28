package com.restaurant.cuisine.service;

import com.restaurant.core.Database;
import com.restaurant.core.EventBus;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.cuisine.dao.LigneCuisineRepository;
import com.restaurant.cuisine.model.EtatPreparation;
import com.restaurant.cuisine.model.LigneCuisine;
import com.restaurant.events.PreparationDemarreeEvent;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import com.restaurant.events.CommandePreteEvent;

/** Coordonne les étapes de préparation et leurs changements de statut. */
public class PreparationService {
    private final LigneCuisineRepository lignes;
    private final Database db;
    private final EventBus bus;

    public PreparationService(LigneCuisineRepository lignes, Database db, EventBus bus) {
        this.lignes = lignes;
        this.db = db;
        this.bus = bus;
    }

    public List<LigneCuisine> file(String poste) {
        return lignes.file(poste == null || poste.isBlank() ? null : poste);
    }

    public LigneCuisine getById(long id) {
        return lignes.findById(id).orElseThrow(() -> new NotFoundException("Ligne de commande introuvable"));
    }

    /** À la confirmation : chaque plat va au poste de sa catégorie le moins chargé. Sans poste, il reste visible « Sans poste ». */
    public void affecterLignes(long commandeId) {
        db.runInTransaction(() -> {
            for (LigneCuisine l : lignes.parCommande(commandeId)) {
                if (l.posteId() != null) continue;
                Optional<Long> poste = lignes.choisirPoste(l.categorie());
                if (poste.isEmpty()) {
                    System.err.println("[CUISINE] Aucun poste pour la catégorie " + l.categorie() + " (ligne " + l.id() + ")");
                    continue;
                }
                lignes.affecter(l.id(), poste.get());
                lignes.ajusterCharge(poste.get(), 1);
            }
        });
    }

    public LigneCuisine demarrer(long id, long employeId) {
        long commandeId = getById(id).commandeId();
        return db.inTransaction(() -> {
            lignes.lockCommande(commandeId);
            LigneCuisine l = lignes.lockById(id).orElseThrow(() -> new NotFoundException("Ligne de commande introuvable"));
            if (l.statut() != EtatPreparation.EN_ATTENTE) throw new BusinessException("Ce plat est déjà démarré ou prêt");
            boolean premiere = lignes.parCommande(l.commandeId()).stream().allMatch(x -> x.statut() == EtatPreparation.EN_ATTENTE);
            bus.publish(new com.restaurant.events.LignePreparationDemarreeEvent(id, l.commandeId(), employeId));
            lignes.demarrer(id, LocalDateTime.now());
            if (premiere) bus.publish(new PreparationDemarreeEvent(l.commandeId(), employeId));
            return getById(id);
        });
    }

    public LigneCuisine terminer(long id, long employeId) {
        long commandeId = getById(id).commandeId();
        return db.inTransaction(() -> {
            lignes.lockCommande(commandeId);
            LigneCuisine l = lignes.lockById(id).orElseThrow(() -> new NotFoundException("Ligne de commande introuvable"));
            // Verrou sur la commande : deux plats terminés en même temps ne doivent pas se croire chacun « pas le dernier »
            if (l.statut() != EtatPreparation.EN_PREPARATION) throw new BusinessException("La préparation de ce plat n'a pas été démarrée");
            lignes.terminer(id, LocalDateTime.now());
            if (l.posteId() != null) lignes.ajusterCharge(l.posteId(), -1);
            if (lignes.parCommande(l.commandeId()).stream().allMatch(x -> x.statut() == EtatPreparation.PRETE))
                bus.publish(new CommandePreteEvent(l.commandeId(), employeId));
            return getById(id);
        });
    }
}
