package com.restaurant.fournisseur.service;

import com.restaurant.core.Database;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.fournisseur.dao.FournisseurRepository;
import com.restaurant.fournisseur.dto.FournisseurRequest;
import com.restaurant.fournisseur.model.Fournisseur;
import java.util.List;

/** Gère les informations et relations avec les fournisseurs. */
public class FournisseurService {
    private final FournisseurRepository repo;
    private final Database db;

    public FournisseurService(FournisseurRepository repo, Database db) {
        this.repo = repo;
        this.db = db;
    }

    public Fournisseur getById(long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Fournisseur introuvable"));
    }

    public List<Fournisseur> lister() {
        return repo.findAll();
    }

    public Fournisseur creer(FournisseurRequest r) {
        return db.inTransaction(() -> getById(repo.creer(r)));
    }

    public Fournisseur modifier(long id, FournisseurRequest r) {
        return db.inTransaction(() -> {
            getById(id);
            repo.modifier(id, r);
            return getById(id);
        });
    }
}
