package com.restaurant.client.service;

import com.restaurant.client.dao.ClientRepository;
import com.restaurant.client.dto.ClientRequest;
import com.restaurant.client.model.Client;
import com.restaurant.core.Database;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import java.util.List;

public class ClientService {
    private final ClientRepository repo;
    private final Database db;

    public ClientService(ClientRepository repo, Database db) {
        this.repo = repo;
        this.db = db;
    }

    public Client getById(long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Client introuvable"));
    }

    public List<Client> rechercher(String q) {
        return repo.rechercher(q == null || q.isBlank() ? null : q.trim());
    }

    public Client creer(ClientRequest r) {
        return db.inTransaction(() -> {
            verifierEmail(r, 0);
            return getById(repo.creer(r));
        });
    }

    public Client modifier(long id, ClientRequest r) {
        return db.inTransaction(() -> {
            getById(id);
            verifierEmail(r, id);
            repo.modifier(id, r);
            return getById(id);
        });
    }

    private void verifierEmail(ClientRequest r, long id) {
        if (r.emailOuNull() == null) return;
        repo.findByEmail(r.emailOuNull()).filter(c -> c.id() != id)
                .ifPresent(c -> {
            throw new BusinessException("Email déjà utilisé");
        });
    }
}
