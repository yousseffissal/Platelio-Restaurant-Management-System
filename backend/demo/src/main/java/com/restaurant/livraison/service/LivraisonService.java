package com.restaurant.livraison.service;

import com.restaurant.core.Database;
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

    public LivraisonService(LivraisonDao dao, Database db, EventBus eventBus) {
        this.dao = dao;
        this.db = db;
        this.eventBus = eventBus;
    }

    public Livraison getById(long id) {
        return dao.findById(id)
                .orElseThrow(() -> new NotFoundException("Livraison introuvable"));
    }

    public PageResult<Livraison> lister(StatutLivraison statut, Long employeId, int page, int taille) {
        var elements = dao.lister(statut, employeId, taille, (page - 1) * taille);
        return new PageResult<>(elements, page, taille, dao.compter(statut, employeId));
    }

    public Livraison creer(LivraisonRequest r) {
        return db.inTransaction(() -> {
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
            dao.assigner(id, employeId);
            eventBus.publish(new LivraisonAssigneeEvent(id, l.commandeId(), employeId));
            return getById(id);
        });
    }

    public Livraison changerStatut(long id, StatutLivraisonRequest r) {
        return db.inTransaction(() -> {
            Livraison l = dao.lockById(id)
                    .orElseThrow(() -> new NotFoundException("Livraison introuvable"));
            if (!l.statut().peutPasserA(r.statut())) {
                throw new BusinessException("Transition impossible : " + l.statut() + " -> " + r.statut());
            }

            LocalDateTime depart = r.statut() == StatutLivraison.EN_COURS ? LocalDateTime.now() : null;
            LocalDateTime remise = r.statut() == StatutLivraison.LIVREE ? LocalDateTime.now() : null;

            dao.changerStatut(id, r.statut(), r.motifEchec(), depart, remise);
            eventBus.publish(new LivraisonStatutChangeEvent(
                    id, l.commandeId(), l.employeId(), l.statut(), r.statut(), r.motifEchec()
            ));
            return getById(id);
        });
    }
}