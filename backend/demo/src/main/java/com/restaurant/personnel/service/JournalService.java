package com.restaurant.personnel.service;

import com.restaurant.core.exception.ValidationException;
import com.restaurant.personnel.dao.JournalDao;
import com.restaurant.personnel.model.JournalAction;

import java.time.LocalDate;
import java.util.List;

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
                    "Identifiant employé invalide");
        }

        if (type == null || type.isBlank()) {

            throw new ValidationException(
                    "Type d'action obligatoire");
        }

        if (type.length() > 60) {

            throw new ValidationException(
                    "Type d'action : 60 caractères maximum");
        }

        dao.creer(employeId, type, details);
    }

    public List<JournalAction> chercher(
            Long employeId,
            LocalDate debut,
            LocalDate fin) {

        if (employeId != null && employeId <= 0) {

            throw new ValidationException(
                    "Identifiant employé invalide");
        }

        if (debut == null || fin == null
                || fin.isBefore(debut)) {

            throw new ValidationException(
                    "Période invalide");
        }

        return dao.chercher(employeId, debut, fin);
    }
}