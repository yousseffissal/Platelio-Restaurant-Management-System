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

public class PlanningService {
    private final AffectationDao dao;
    private final EmployeRepository employes;
    private final Database db;
    public PlanningService(AffectationDao dao, EmployeRepository employes, Database db) {
        this.dao = dao; this.employes = employes; this.db = db;
    }
    public List<AffectationHoraire> periode(LocalDate debut, LocalDate fin, Long employeId) { return dao.periode(debut, fin, employeId); }
    /** id = 0 pour une création. */
    public AffectationHoraire enregistrer(long id, AffectationHoraire r) {
        if (r.date() == null || r.heureDebut() == null || r.heureFin() == null || !r.heureFin().isAfter(r.heureDebut()))
            throw new ValidationException("Date et heures valides obligatoires");
        var a = new AffectationHoraire(id, r.employeId(), r.date(), r.heureDebut(), r.heureFin(), r.poste());
        return db.inTransaction(() -> {
            // Verrou sur l'employé : deux créations simultanées ne peuvent pas se chevaucher
            if (!employes.lockById(a.employeId()).map(Employe::actif).orElse(false))
                throw new BusinessException("Employé introuvable ou inactif");
            if (id != 0 && dao.findById(id).isEmpty()) throw new NotFoundException("Affectation introuvable");
            if (dao.periode(a.date(), a.date(), a.employeId()).stream().anyMatch(a::chevauche))
                throw new BusinessException("Chevauchement avec une autre affectation");
            long cle = id;
            if (id == 0) cle = dao.creer(a); else dao.modifier(a);
            return dao.findById(cle).orElseThrow();
        });
    }
    public void supprimer(long id) {
        if (!dao.deleteById(id)) throw new NotFoundException("Affectation introuvable");
    }
}
