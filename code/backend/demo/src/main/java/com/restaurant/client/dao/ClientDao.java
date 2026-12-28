package com.restaurant.client.dao;

import com.restaurant.client.dto.ClientRequest;
import com.restaurant.client.model.Client;
import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import java.util.List;
import java.util.Optional;

public class ClientDao extends GenericDao<Client, Long> implements ClientRepository {
    public ClientDao(Database db) {
        super(db, "client", rs -> new Client(rs.getLong("id"), rs.getString("nom"), rs.getString("prenom"),
                rs.getString("telephone"), rs.getString("email"), rs.getString("adresse_livraison")));
    }

    public Optional<Client> findByEmail(String email) {
        return queryOne("SELECT * FROM client WHERE email = ?", email);
    }

    public List<Client> rechercher(String q) {
        String like = q == null ? null : "%" + q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        return query("SELECT * FROM client WHERE (? IS NULL OR nom LIKE ? OR prenom LIKE ? OR telephone LIKE ?) ORDER BY id DESC LIMIT 50",
                like, like, like, like);
    }

    public long creer(ClientRequest r) {
        return insert("INSERT INTO client (nom, prenom, telephone, email, adresse_livraison) VALUES (?,?,?,?,?)",
                r.nom(), r.prenom(), r.telephone(), r.emailOuNull(), r.adresse());
    }

    public void modifier(long id, ClientRequest r) {
        update("UPDATE client SET nom=?, prenom=?, telephone=?, email=?, adresse_livraison=? WHERE id=?",
                r.nom(), r.prenom(), r.telephone(), r.emailOuNull(), r.adresse(), id);
    }
}
