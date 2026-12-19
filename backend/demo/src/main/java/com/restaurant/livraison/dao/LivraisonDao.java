package com.restaurant.livraison.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.livraison.dto.LivraisonRequest;
import com.restaurant.livraison.model.Livraison;
import com.restaurant.livraison.model.StatutLivraison;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public class LivraisonDao extends GenericDao<Livraison, Long> {
    private static final String FILTRE =
            " WHERE (? IS NULL OR statut = ?) AND (? IS NULL OR employe_id = ?)";

    public LivraisonDao(Database db) {
        super(db, "livraison", rs -> new Livraison(
                rs.getLong("id"),
                rs.getLong("commande_id"),
                rs.getObject("employe_id", Long.class),
                rs.getString("adresse_livraison"),
                rs.getString("telephone_contact"),
                rs.getString("instructions_client"),
                StatutLivraison.valueOf(rs.getString("statut")),
                rs.getObject("heure_recuperation", LocalDateTime.class),
                rs.getObject("heure_depart", LocalDateTime.class),
                rs.getObject("heure_remise", LocalDateTime.class),
                rs.getString("motif_echec")
        ));
    }

    public Optional<Livraison> lockById(long id) {
        return queryOne("SELECT * FROM livraison WHERE id = ? FOR UPDATE", id);
    }

    public Optional<Livraison> findByCommandeId(long commandeId) {
        return queryOne("SELECT * FROM livraison WHERE commande_id = ?", commandeId);
    }

    public List<Livraison> lister(StatutLivraison statut, Long employeId, int limite, int decalage) {
        String s = statut == null ? null : statut.name();
        return query(
                "SELECT * FROM livraison" + FILTRE + " ORDER BY id DESC LIMIT ? OFFSET ?",
                s, s, employeId, employeId, limite, decalage
        );
    }

    public long compter(StatutLivraison statut, Long employeId) {
        String s = statut == null ? null : statut.name();
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement("SELECT COUNT(*) FROM livraison" + FILTRE)) {
                ps.setString(1, s);
                ps.setString(2, s);
                ps.setObject(3, employeId);
                ps.setObject(4, employeId);
                try (var rs = ps.executeQuery()) {
                    rs.next();
                    return rs.getLong(1);
                }
            }
        });
    }

    public long creer(LivraisonRequest r) {
        boolean assignee = r.employeId() != null;
        return insert(
                """
                INSERT INTO livraison (
                    commande_id,
                    employe_id,
                    adresse_livraison,
                    telephone_contact,
                    instructions_client,
                    statut,
                    heure_recuperation
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                r.commandeId(),
                r.employeId(),
                r.adresseLivraison().trim(),
                r.telephoneContact().trim(),
                r.instructionsClient(),
                assignee ? StatutLivraison.ASSIGNEE.name() : StatutLivraison.EN_ATTENTE.name(),
                assignee ? LocalDateTime.now() : null
        );
    }

    public void assigner(long id, long employeId) {
        update(
                "UPDATE livraison SET employe_id = ?, statut = ?, heure_recuperation = ? WHERE id = ?",
                employeId,
                StatutLivraison.ASSIGNEE.name(),
                LocalDateTime.now(),
                id
        );
    }

    public void changerStatut(long id, StatutLivraison statut, String motifEchec,
            LocalDateTime heureDepart, LocalDateTime heureRemise) {
        update(
                """
                UPDATE livraison
                SET statut = ?,
                    motif_echec = COALESCE(?, motif_echec),
                    heure_depart = COALESCE(?, heure_depart),
                    heure_remise = COALESCE(?, heure_remise)
                WHERE id = ?
                """,
                statut.name(),
                motifEchec,
                heureDepart,
                heureRemise,
                id
        );
    }
}