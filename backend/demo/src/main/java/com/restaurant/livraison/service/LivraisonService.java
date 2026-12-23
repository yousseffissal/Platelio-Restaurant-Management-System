package com.restaurant.livraison.service;

import com.restaurant.core.AuthUser;
import com.restaurant.core.Role;
import com.restaurant.core.Database;
import com.restaurant.core.exception.ForbiddenException;
import com.restaurant.commande.dao.CommandeDao;
import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.commande.model.StatutCommande;
import com.restaurant.personnel.dao.EmployeRepository;
import com.restaurant.personnel.model.RoleEmploye;
import java.util.Objects;
import com.restaurant.core.EventBus;
import com.restaurant.core.PageResult;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.livraison.dao.LivraisonDao;
import com.restaurant.livraison.dto.LivraisonRequest;
import com.restaurant.livraison.dto.StatutLivraisonRequest;
import com.restaurant.livraison.event.LivraisonAssigneeEvent;
import com.restaurant.livraison.event.LivraisonStatutChangeEvent;
import com.restaurant.livraison.model.Livraison;
import com.restaurant.livraison.model.StatutLivraison;
import java.time.LocalDateTime;

public class LivraisonService {
    private final LivraisonDao dao;
    private final Database db;
    private final EventBus eventBus;
    private final EmployeRepository employes;
    private final CommandeDao commandes;

    public LivraisonService(LivraisonDao dao, Database db, EventBus eventBus,
            EmployeRepository employes, CommandeDao commandes) {
        this.dao = dao;
        this.db = db;
        this.eventBus = eventBus;
        this.employes = employes;
        this.commandes = commandes;
    }

    public Livraison getById(long id) {
        return dao.findById(id)
                .orElseThrow(() -> new NotFoundException("Livraison introuvable"));
    }

    public Livraison getById(long id, AuthUser auteur) {
        Livraison livraison = getById(id);
        verifierAcces(livraison, auteur);
        return livraison;
    }

    private static void verifierAcces(Livraison livraison, AuthUser auteur) {
        if (auteur.role() == Role.LIVREUR && !Objects.equals(livraison.employeId(), auteur.id()))
            throw new ForbiddenException("Cette livraison ne vous est pas assignée");
    }

    private void verifierLivreur(long id) {
        var employe = employes.lockById(id)
                .orElseThrow(() -> new NotFoundException("Employé introuvable"));
        if (!employe.actif() || employe.role() != RoleEmploye.LIVREUR)
            throw new BusinessException("Un livreur actif est obligatoire");
    }

    public PageResult<Livraison> lister(StatutLivraison statut, Long employeId, int page, int taille) {
        var elements = dao.lister(statut, employeId, taille, (page - 1) * taille);
        return new PageResult<>(elements, page, taille, dao.compter(statut, employeId));
    }

    public Livraison creer(LivraisonRequest r) {
        return db.inTransaction(() -> {
            var commande = commandes.lockById(r.commandeId())
                    .orElseThrow(() -> new NotFoundException("Commande introuvable"));
            if (commande.modeConsommation() != ModeConsommation.LIVRAISON
                    || commande.statut().estFinale() || commande.statut() == StatutCommande.LIVREE)
                throw new BusinessException("La commande n'est pas livrable");
            if (dao.findByCommandeId(r.commandeId()).isPresent())
                throw new BusinessException("Une livraison existe déjà pour cette commande");
            if (r.employeId() != null) verifierLivreur(r.employeId());
            long id = dao.creer(r);
            Livraison l = getById(id);
            if (l.employeId() != null) {
                eventBus.publish(new LivraisonAssigneeEvent(id, l.commandeId(), l.employeId()));
            }
            return l;
        });
    }

    public Livraison assigner(long id, long employeId) {
        return db.inTransaction(() -> {
            Livraison l = dao.lockById(id)
                    .orElseThrow(() -> new NotFoundException("Livraison introuvable"));
            if (l.statut() != StatutLivraison.EN_ATTENTE && l.statut() != StatutLivraison.ASSIGNEE) {
                throw new BusinessException("Impossible d'assigner une livraison au statut " + l.statut());
            }
            verifierLivreur(employeId);
            dao.assigner(id, employeId);
            eventBus.publish(new LivraisonAssigneeEvent(id, l.commandeId(), employeId));
            return getById(id);
        });
    }

    public Livraison changerStatut(long id, StatutLivraisonRequest r, AuthUser auteur) {
        return db.inTransaction(() -> {
            Livraison l = dao.lockById(id)
                    .orElseThrow(() -> new NotFoundException("Livraison introuvable"));
            verifierAcces(l, auteur);
            if (r.statut() == StatutLivraison.ASSIGNEE)
                throw new BusinessException("Utilisez la route d'assignation");
            if (l.employeId() == null)
                throw new BusinessException("La livraison doit être assignée");
            if (!l.statut().peutPasserA(r.statut())) {
                throw new BusinessException("Transition impossible : " + l.statut() + " -> " + r.statut());
            }

            LocalDateTime recuperation = r.statut() == StatutLivraison.RECUPEREE ? LocalDateTime.now() : null;
            LocalDateTime depart = r.statut() == StatutLivraison.EN_ROUTE ? LocalDateTime.now() : null;
            LocalDateTime remise = r.statut() == StatutLivraison.LIVREE ? LocalDateTime.now() : null;

            dao.changerStatut(id, r.statut(), r.motifEchec(), recuperation, depart, remise);
            eventBus.publish(new LivraisonStatutChangeEvent(
                    id, l.commandeId(), l.employeId(), l.statut(), r.statut(), r.motifEchec()
            ));
            return getById(id);
        });
    }
}