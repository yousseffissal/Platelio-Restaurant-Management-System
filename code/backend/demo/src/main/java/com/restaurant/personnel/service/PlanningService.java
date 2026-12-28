package com.restaurant.personnel.service;

import com.restaurant.core.Database;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.personnel.dao.AffectationDao;
import com.restaurant.personnel.dao.EmployeRepository;
import com.restaurant.personnel.model.AffectationHoraire;
import com.restaurant.personnel.model.Employe;
import java.time.LocalDate;
import java.util.List;

/** Gère les affectations horaires et leur consultation. */
public class PlanningService {
    private final AffectationDao dao;
    private final EmployeRepository employes;
    private final Database db;
    private final JournalService journal;

    public PlanningService(
            AffectationDao dao,
            EmployeRepository employes,
            Database db,
            JournalService journal) {

        this.dao = dao;
        this.employes = employes;
        this.db = db;
        this.journal = journal;
    }

    public List<AffectationHoraire> periode(
            LocalDate debut,
            LocalDate fin,
            Long employeId) {

        if (debut == null || fin == null
                || fin.isBefore(debut)) {

            throw new ValidationException(
                    "Période invalide");
        }

        if (employeId != null && employeId <= 0) {

            throw new ValidationException(
                    "Identifiant employé invalide");
        }

        return dao.periode(debut, fin, employeId);
    }

    public AffectationHoraire enregistrer(
            long id,
            AffectationHoraire r,
            long auteur) {

        if (id < 0 || r.employeId() <= 0) {

            throw new ValidationException(
                    "Identifiant invalide");
        }

        if (r.date() == null
                || r.heureDebut() == null
                || r.heureFin() == null
                || !r.heureFin().isAfter(r.heureDebut())) {

            throw new ValidationException(
                    "Date et heures valides obligatoires");
        }

        if (r.poste() == null || r.poste().isBlank()) {

            throw new ValidationException(
                    "Poste obligatoire");
        }

        if (r.poste().length() > 60) {

            throw new ValidationException(
                    "Poste : 60 caractères maximum");
        }

        var a = new AffectationHoraire(
                id,
                r.employeId(),
                r.date(),
                r.heureDebut(),
                r.heureFin(),
                r.poste());

        return db.inTransaction(() -> {

            if (!employes.lockById(a.employeId())
                    .map(Employe::actif)
                    .orElse(false)) {

                throw new BusinessException(
                        "Employé introuvable ou inactif");
            }

            if (id != 0 && dao.findById(id).isEmpty()) {

                throw new NotFoundException(
                        "Affectation introuvable");
            }

            if (dao.periode(
                    a.date(),
                    a.date(),
                    a.employeId()).stream().anyMatch(a::chevauche)) {

                throw new BusinessException(
                        "Chevauchement avec une autre affectation");
            }

            long cle = id;

            if (id == 0) {

                cle = dao.creer(a);

                journal.enregistrer(
                        auteur,
                        "PLANNING_CREE",
                        "Affectation " + cle
                                + " - Employé " + a.employeId());

            } else {

                dao.modifier(a);

                journal.enregistrer(
                        auteur,
                        "PLANNING_MODIFIE",
                        "Affectation " + cle
                                + " - Employé " + a.employeId());
            }

            return dao.findById(cle).orElseThrow();
        });
    }

    public void supprimer(long id, long auteur) {

        if (id <= 0) {
            throw new ValidationException(
                    "Identifiant invalide");
        }

        db.runInTransaction(() -> {

            if (!dao.deleteById(id)) {
                throw new NotFoundException(
                        "Affectation introuvable");
            }

            journal.enregistrer(
                    auteur,
                    "PLANNING_SUPPRIME",
                    "Affectation " + id);
        });
    }
}
