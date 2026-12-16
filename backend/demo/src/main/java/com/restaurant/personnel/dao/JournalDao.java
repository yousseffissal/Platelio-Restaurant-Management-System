package com.restaurant.personnel.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.personnel.model.JournalAction;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class JournalDao
        extends GenericDao<JournalAction, Long> {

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

    public void creer(
            long employeId,
            String type,
            String details) {

        insert(
            """
            INSERT INTO journal_action (
                employe_id,
                date_heure,
                type_action,
                details
            )
            VALUES (?, ?, ?, ?)
            """,
            employeId,
            LocalDateTime.now(),
            type,
            details
        );
    }

    public List<JournalAction> chercher(
            Long employeId,
            LocalDate debut,
            LocalDate fin) {

        return query(
            """
            SELECT *
            FROM journal_action
            WHERE (? IS NULL OR employe_id = ?)
            AND date_heure >= ?
            AND date_heure < ?
            ORDER BY date_heure DESC
            LIMIT 200
            """,
            employeId,
            employeId,
            debut.atStartOfDay(),
            fin.plusDays(1).atStartOfDay()
        );
    }
}