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

    /** La liste de travail exclut les commandes clôturées avant la pagination. */
    public com.restaurant.core.PageResult<Livraison> listerActives(StatutLivraison statut, long employeId,
            int page, int taille) {
        return listerActives(statut, employeId, page, taille, null);
    }

    public com.restaurant.core.PageResult<Livraison> listerActives(StatutLivraison statut, long employeId,
            int page, int taille, String recherche) {
        String s = statut == null ? null : statut.name();
        String from = """
                FROM livraison l JOIN commande c ON c.id = l.commande_id
                WHERE l.employe_id = ? AND (? IS NULL OR l.statut = ?)
                  AND c.statut <> 'TERMINEE'
                """ + (statut == null ? " AND l.statut <> 'ECHOUEE'" : "");
        var args = new java.util.ArrayList<Object>();
        java.util.Collections.addAll(args, employeId, s, s);
        if (recherche != null && !recherche.isBlank()) {
            from += " AND LOCATE(?, LOWER(CONCAT_WS(' ', l.id, c.id, c.numero_unique, l.adresse_livraison, l.telephone_contact, REPLACE(l.statut, '_', ' '), DATE_FORMAT(c.date_creation, '%Y-%m-%d')))) > 0";
            args.add(recherche.trim().toLowerCase(java.util.Locale.ROOT));
        }
        final String filtre = from;
        long total = db.withConnection(conn -> {
            try (var ps = conn.prepareStatement("SELECT COUNT(*) " + filtre)) {
                for (int i = 0; i < args.size(); i++) ps.setObject(i + 1, args.get(i));
                try (var rs = ps.executeQuery()) {
                    rs.next();
                    return rs.getLong(1);
                }
            }
        });
        args.add(taille);
        args.add((page - 1) * taille);
        return new com.restaurant.core.PageResult<>(query("SELECT l.* " + filtre +
                " ORDER BY c.date_creation ASC, c.id ASC LIMIT ? OFFSET ?", args.toArray()),
                page, taille, total);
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
                    statut
                )
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                r.commandeId(),
                r.employeId(),
                r.adresseLivraison().trim(),
                r.telephoneContact().trim(),
                r.instructionsClient(),
                assignee ? StatutLivraison.ASSIGNEE.name() : StatutLivraison.EN_ATTENTE.name()
        );
    }

    public void assigner(long id, long employeId) {
        update(
                "UPDATE livraison SET employe_id = ?, statut = ? WHERE id = ?",
                employeId,
                StatutLivraison.ASSIGNEE.name(),
                id
        );
    }

    public void changerStatut(long id, StatutLivraison statut, String motifEchec,
            LocalDateTime heureRecuperation, LocalDateTime heureDepart, LocalDateTime heureRemise) {
        update(
                """
                UPDATE livraison
                SET statut = ?,
                    motif_echec = COALESCE(?, motif_echec),
                    heure_recuperation = COALESCE(?, heure_recuperation),
                    heure_depart = COALESCE(?, heure_depart),
                    heure_remise = COALESCE(?, heure_remise)
                WHERE id = ?
                """,
                statut.name(),
                motifEchec,
                heureRecuperation,
                heureDepart,
                heureRemise,
                id
        );
    }
}
