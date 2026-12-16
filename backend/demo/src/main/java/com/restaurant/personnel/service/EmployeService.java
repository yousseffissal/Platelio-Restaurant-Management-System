package com.restaurant.personnel.service;

import com.restaurant.core.Database;
import com.restaurant.core.PageResult;
import com.restaurant.core.PasswordHasher;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.personnel.dao.EmployeRepository;
import com.restaurant.personnel.dto.EmployeDto;
import com.restaurant.personnel.dto.EmployeRequest;
import com.restaurant.personnel.model.Employe;
import com.restaurant.personnel.model.RoleEmploye;
import java.util.List;

public class EmployeService {
    private final EmployeRepository repo;
    private final Database db;
    private final JournalService journal;
    public EmployeService(EmployeRepository repo, Database db, JournalService journal) {
        this.repo = repo; this.db = db; this.journal = journal;
    }
    public Employe getById(long id) { return repo.findById(id).orElseThrow(() -> new NotFoundException("Employé introuvable")); }

    public List<Employe> listerLivreursDisponibles() { return repo.livreursDisponibles(); }
    
    public PageResult<EmployeDto> lister(RoleEmploye role, int page, int taille) {
        var liste = repo.lister(role, taille, (page - 1) * taille).stream().map(EmployeDto::from).toList();
        return new PageResult<>(liste, page, taille, repo.compter(role));
    }
    public Employe creer(EmployeRequest r, long auteur) {
        return db.inTransaction(() -> {
            long id = repo.creer(r, PasswordHasher.hash(r.motDePasse()));
            journal.enregistrer(auteur, "EMPLOYE_CREE", "Employé " + id);
            return getById(id);
        });
    }
    public Employe modifier(long id, EmployeRequest r, long auteur) {
        return db.inTransaction(() -> {
            Employe e = getById(id);
            if (id == auteur && r.role() != e.role()) throw new BusinessException("Impossible de changer son propre rôle");
            repo.modifier(id, r, r.motDePasse() == null ? e.motDePasse() : PasswordHasher.hash(r.motDePasse()));
            journal.enregistrer(auteur, "EMPLOYE_MODIFIE", "Employé " + id);
            return getById(id);
        });
    }
    public Employe activer(long id, boolean actif, long auteur) {
        if (id == auteur && !actif) throw new BusinessException("Impossible de désactiver son propre compte");
        return db.inTransaction(() -> {
            getById(id);
            repo.activer(id, actif);
            journal.enregistrer(auteur, actif ? "EMPLOYE_ACTIVE" : "EMPLOYE_DESACTIVE", "Employé " + id);
            return getById(id);
        });
    }
}
