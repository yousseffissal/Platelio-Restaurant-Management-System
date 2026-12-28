package com.restaurant.salle.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.salle.model.Reservation;
import com.restaurant.salle.model.StatutReservation;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class ReservationDao extends GenericDao<Reservation, Long> implements ReservationRepository {
    public ReservationDao(Database db) {
        super(db, "reservation", rs -> new Reservation(rs.getLong("id"), rs.getLong("client_id"), rs.getObject("table_id",
                Long.class),
                rs.getObject("date_heure", LocalDateTime.class), rs.getInt("nombre_personnes"),
                StatutReservation.valueOf(rs.getString("statut")), rs.getString("notes"), rs.getString("reference"),
                rs.getBigDecimal("frais_reservation"), rs.getObject("arrivee_at", LocalDateTime.class), rs.getObject("depart_at",
                LocalDateTime.class)));
    }

    public List<Reservation> lister(LocalDate date, StatutReservation statut) {
        LocalDateTime debut = date == null ? null : date.atStartOfDay();
        LocalDateTime fin = date == null ? null : date.plusDays(1).atStartOfDay();
        String s = statut == null ? null : statut.name();
        return query("SELECT * FROM reservation WHERE (? IS NULL OR (date_heure >= ? AND date_heure < ?)) AND (? IS NULL OR statut = ?) ORDER BY date_heure DESC, id DESC",
                debut, debut, fin, s, s);
    }

    public List<Reservation> actives(LocalDateTime debut, LocalDateTime fin) {
        return query("SELECT * FROM reservation WHERE statut IN ('EN_ATTENTE','CONFIRMEE','ARRIVEE','HONOREE') AND date_heure < ? AND date_heure > ?",
                fin, debut.minus(Reservation.DUREE));
    }

    public java.util.Optional<Reservation> parReference(String ref) {
        return queryOne("SELECT * FROM reservation WHERE reference=?", ref);
    }

    public List<Reservation> pourClient(long id) {
        return query("SELECT * FROM reservation WHERE client_id=? ORDER BY date_heure DESC", id);
    }

    public java.util.Optional<Reservation> visite(long table) {
        return queryOne("SELECT * FROM reservation WHERE table_id=? AND statut='HONOREE'", table);
    }

    public long creer(Reservation r) {
        return insert("INSERT INTO reservation (client_id, table_id, date_heure, nombre_personnes, statut, notes, reference, frais_reservation) VALUES (?,?,?,?,?,?,?,?)",
                r.clientId(), r.tableId(), r.dateHeure(), r.nombrePersonnes(), r.statut().name(), r.notes(),
                r.reference(), r.fraisReservation());
    }

    public void mettreAJour(Reservation r) {
        update("UPDATE reservation SET table_id = ?, statut = ?, frais_reservation=?, arrivee_at=?, depart_at=? WHERE id = ?",
                r.tableId(), r.statut().name(), r.fraisReservation(), r.arriveeAt(), r.departAt(), r.id());
    }
}
