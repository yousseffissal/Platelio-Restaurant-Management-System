package com.restaurant.personnel.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.personnel.model.AffectationHoraire;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public class AffectationDao
        extends GenericDao<AffectationHoraire, Long> {

    public AffectationDao(Database db) {

        super(db, "affectation_horaire", rs ->
            new AffectationHoraire(

                rs.getLong("id"),
                rs.getLong("employe_id"),
                rs.getObject("date", LocalDate.class),
                rs.getObject("heure_debut", LocalTime.class),
                rs.getObject("heure_fin", LocalTime.class),
                rs.getString("service_ou_poste")

            )
        );
    }

    public List<AffectationHoraire> periode(
            LocalDate debut,
            LocalDate fin,
            Long employeId) {

        return query(
            """
            SELECT *
            FROM affectation_horaire
            WHERE date BETWEEN ? AND ?
            AND (? IS NULL OR employe_id = ?)
            ORDER BY date, heure_debut
            """,
            debut, fin, employeId, employeId
        );
    }

    public long creer(AffectationHoraire a) {

        return insert(
            """
            INSERT INTO affectation_horaire (
                employe_id,
                date,
                heure_debut,
                heure_fin,
                service_ou_poste
            )
            VALUES (?, ?, ?, ?, ?)
            """,
            a.employeId(),
            a.date(),
            a.heureDebut(),
            a.heureFin(),
            a.poste()
        );
    }

    public void modifier(AffectationHoraire a) {

        update(
            """
            UPDATE affectation_horaire
            SET employe_id = ?,
                date = ?,
                heure_debut = ?,
                heure_fin = ?,
                service_ou_poste = ?
            WHERE id = ?
            """,
            a.employeId(),
            a.date(),
            a.heureDebut(),
            a.heureFin(),
            a.poste(),
            a.id()
        );
    }
}
