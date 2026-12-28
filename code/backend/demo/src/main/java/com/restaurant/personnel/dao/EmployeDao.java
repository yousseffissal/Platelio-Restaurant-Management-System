package com.restaurant.personnel.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.personnel.dto.EmployeRequest;
import com.restaurant.personnel.model.Employe;
import com.restaurant.personnel.model.RoleEmploye;
import java.util.List;
import java.util.Optional;

public class EmployeDao extends GenericDao<Employe, Long> implements EmployeRepository {
    private static final String FILTRE = " WHERE (? IS NULL OR role = ?)";

    public EmployeDao(Database db) {

        super(db, "employe", rs -> new Employe(

                rs.getLong("id"),
                rs.getString("matricule"),
                rs.getString("nom"),
                rs.getString("prenom"),
                rs.getString("telephone"),
                rs.getString("email"),
                rs.getString("mot_de_passe_hash"),
                RoleEmploye.valueOf(rs.getString("role")),
                rs.getBoolean("actif"),
                rs.getBoolean("disponible_livraison")

        ));
    }

    public Optional<Employe> lockById(long id) {
        return queryOne("SELECT * FROM employe WHERE id = ? FOR UPDATE", id);
    }

    public Optional<Employe> findByIdentifiant(String i) {
        return queryOne("SELECT * FROM employe WHERE matricule = ? OR email = ?", i, i);
    }

    public List<Employe> lister(RoleEmploye role, int limite, int decalage) {
        String r = role == null ? null : role.name();
        return query("SELECT * FROM employe" + FILTRE + " ORDER BY nom, id LIMIT ? OFFSET ?", r, r, limite,
                decalage);
    }

    public long compter(RoleEmploye role) {
        String r = role == null ? null : role.name();
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement("SELECT COUNT(*) FROM employe" + FILTRE)) {
                ps.setString(1, r);
                ps.setString(2, r);
                try (var rs = ps.executeQuery()) {
                    rs.next();
                    return rs.getLong(1);
                }
            }
        });
    }

    public List<Employe> livreursDisponibles() {
        return query("SELECT * FROM employe WHERE role = 'LIVREUR' AND actif = TRUE AND disponible_livraison = TRUE");
    }

    public long creer(EmployeRequest r, String hash) {

        return insert(
                """
                        INSERT INTO employe (
                            matricule,
                            nom,
                            prenom,
                            telephone,
                            email,
                            mot_de_passe_hash,
                            role,
                            actif,
                            disponible_livraison
                        )
                        VALUES (?, ?, ?, ?, ?, ?, ?, TRUE, ?)
                        """,

                r.matricule(),
                r.nom(),
                r.prenom(),
                r.telephone(),
                r.email(),
                hash,
                r.role().name(),
                r.disponibleLivraison());
    }

    public void modifier(long id, EmployeRequest r, String hash) {

        update(
                """
                        UPDATE employe
                        SET matricule = ?,
                            nom = ?,
                            prenom = ?,
                            telephone = ?,
                            email = ?,
                            mot_de_passe_hash = ?,
                            role = ?,
                            disponible_livraison = ?
                        WHERE id = ?
                        """,

                r.matricule(),
                r.nom(),
                r.prenom(),
                r.telephone(),
                r.email(),
                hash,
                r.role().name(),
                r.disponibleLivraison(),
                id);
    }

    public void activer(long id, boolean actif) {
        update("UPDATE employe SET actif = ? WHERE id = ?", actif, id);
    }
}
