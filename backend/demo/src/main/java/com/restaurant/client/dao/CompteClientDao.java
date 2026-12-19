package com.restaurant.client.dao;

import com.restaurant.client.model.CompteClient;
import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import java.util.Optional;

public class CompteClientDao extends GenericDao<CompteClient, Long> {
    public CompteClientDao(Database db) {
        super(db, "compte_client", rs -> new CompteClient(
                rs.getLong("id"), rs.getString("email_connexion"),
                rs.getString("mot_de_passe_hash"), rs.getBoolean("actif")));
    }

    public Optional<CompteClient> findByEmail(String email) {
        return queryOne("SELECT * FROM compte_client WHERE email_connexion = ?", email);
    }

    public Optional<CompteClient> lockById(long id) {
        return queryOne("SELECT * FROM compte_client WHERE id = ? FOR UPDATE", id);
    }

    public void creer(long clientId, String email, String hash) {
        update("""
                INSERT INTO compte_client (id, email_connexion, mot_de_passe_hash)
                VALUES (?, ?, ?)
                """, clientId, email, hash);
    }
}
