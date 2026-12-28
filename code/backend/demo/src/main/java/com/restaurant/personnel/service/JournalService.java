package com.restaurant.personnel.service;

import com.restaurant.core.PageResult;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.personnel.dao.JournalDao;
import com.restaurant.personnel.model.JournalAction;
import com.restaurant.personnel.model.JournalCategorie;

import java.time.LocalDate;

/** Centralise l’enregistrement et la consultation des actions. */
public class JournalService {

    private final JournalDao dao;

    public JournalService(JournalDao dao) {
        this.dao = dao;
    }

    public void enregistrer(
            long employeId,
            String type,
            String details) {

        if (employeId <= 0) {
            throw new ValidationException(
                "Identifiant employé invalide"
            );
        }

        if (type == null || type.isBlank()) {
            throw new ValidationException(
                "Type d'action obligatoire"
            );
        }

        if (type.length() > 60) {
            throw new ValidationException(
                "Type d'action : 60 caractères maximum"
            );
        }

        dao.creer(employeId, type, details);
    }

    public PageResult<JournalAction> chercher(
            Long employeId,
            LocalDate debut,
            LocalDate fin,
            int page,
            int taille) {
        return chercher(employeId, debut, fin, page, taille, JournalCategorie.TOUTES);
    }

    public PageResult<JournalAction> chercher(
            Long employeId,
            LocalDate debut,
            LocalDate fin,
            int page,
            int taille,
            JournalCategorie categorie) {
        return chercher(employeId, debut, fin, page, taille, categorie, null);
    }

    public PageResult<JournalAction> chercher(Long employeId, LocalDate debut, LocalDate fin,
            int page, int taille, JournalCategorie categorie, String recherche) {
        if (recherche != null && recherche.length() > 150) throw new ValidationException("Recherche trop longue");
        if (employeId != null && employeId <= 0) {
            throw new ValidationException(
                "Identifiant employé invalide"
            );
        }

        if (debut == null || fin == null
                || fin.isBefore(debut)) {

            throw new ValidationException(
                "Période invalide"
            );
        }

        if (page < 1) {
            throw new ValidationException(
                "Numéro de page invalide"
            );
        }

        if (taille < 1 || taille > 100) {
            throw new ValidationException(
                "Taille de page : entre 1 et 100"
            );
        }

        return dao.chercher(
            employeId,
            debut,
            fin,
            page,
            taille,
            categorie == null ? JournalCategorie.TOUTES : categorie, recherche
        );
    }
}
