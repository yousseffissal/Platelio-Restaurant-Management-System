package com.restaurant.personnel.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.core.PageResult;
import com.restaurant.personnel.model.JournalAction;
import com.restaurant.personnel.model.JournalCategorie;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class JournalDao extends GenericDao<JournalAction, Long> {

    // Même filtre pour le COUNT et le SELECT paginé.
    private static final String FILTRES = """
            WHERE (? IS NULL OR employe_id = ?)
            AND date_heure >= ?
            AND date_heure < ?
            AND (? IS NULL OR type_action LIKE ? ESCAPE '!')
            AND (? IS NULL OR LOCATE(?, LOWER(CONCAT_WS(' ', id, employe_id, REPLACE(type_action, '_', ' '),
              details, DATE_FORMAT(date_heure, '%Y-%m-%d'), DATE_FORMAT(date_heure, '%d/%m/%Y'),
              (SELECT CONCAT_WS(' ', e.prenom, e.nom, e.matricule) FROM employe e WHERE e.id = journal_action.employe_id)))) > 0)
            """;

    public JournalDao(Database db) {
        super(db, "journal_action", rs ->
                new JournalAction(
                        rs.getLong("id"),
                        rs.getLong("employe_id"),
                        rs.getObject("date_heure", LocalDateTime.class),
                        rs.getString("type_action"),
                        rs.getString("details")
                )
        );
    }

    public void creer(long employeId, String type, String details) {
        insert("""
                INSERT INTO journal_action (employe_id, date_heure, type_action, details)
                VALUES (?, ?, ?, ?)
                """, employeId, LocalDateTime.now(), type, details);
    }

    // Compatibilité avec les appels existants sans catégorie.
    public PageResult<JournalAction> chercher(
            Long employeId,
            LocalDate debut,
            LocalDate fin,
            int page,
            int taille) {
        return chercher(employeId, debut, fin, page, taille, JournalCategorie.TOUTES);
    }

    public PageResult<JournalAction> chercher(
            Long employeId,
            LocalDate debut,
            LocalDate fin,
            int page,
            int taille,
            JournalCategorie categorie) {
        return chercher(employeId, debut, fin, page, taille, categorie, null);
    }

    public PageResult<JournalAction> chercher(Long employeId, LocalDate debut, LocalDate fin,
            int page, int taille, JournalCategorie categorie, String recherche) {
        String q = recherche == null || recherche.isBlank() ? null : recherche.trim().toLowerCase(java.util.Locale.ROOT);
        long offset = ((long) page - 1) * taille;
        String motif = categorie.motifSql();
        LocalDateTime debutInclus = debut.atStartOfDay();
        LocalDateTime finExclue = fin.plusDays(1).atStartOfDay();

        return db.inTransaction(() -> {
            long total = compter(employeId, debutInclus, finExclue, motif, q);

            List<JournalAction> elements = query(
                    "SELECT * FROM journal_action " + FILTRES + """
                    ORDER BY date_heure DESC, id DESC
                    LIMIT ? OFFSET ?
                    """,
                    employeId, employeId, debutInclus, finExclue,
                    motif, motif, q, q, taille, offset
            );

            return new PageResult<>(elements, page, taille, total);
        });
    }

    private long compter(
            Long employeId,
            LocalDateTime debut,
            LocalDateTime fin,
            String motif, String q) {

        return db.withConnection(c -> {
            try (var ps = c.prepareStatement("SELECT COUNT(*) FROM journal_action " + FILTRES)) {
                ps.setObject(1, employeId);
                ps.setObject(2, employeId);
                ps.setObject(3, debut);
                ps.setObject(4, fin);
                ps.setString(5, motif);
                ps.setString(6, motif);
                ps.setString(7, q);
                ps.setString(8, q);

                try (var rs = ps.executeQuery()) {
                    rs.next();
                    return rs.getLong(1);
                }
            }
        });
    }
}
