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
        super(db, "reservation", rs -> new Reservation(rs.getLong("id"), rs.getLong("client_id"), rs.getObject("table_id", Long.class),
                rs.getObject("date_heure", LocalDateTime.class), rs.getInt("nombre_personnes"),
                StatutReservation.valueOf(rs.getString("statut")), rs.getString("notes")));
    }
    public List<Reservation> lister(LocalDate date, StatutReservation statut) {
        LocalDateTime debut = date == null ? null : date.atStartOfDay();
        LocalDateTime fin = date == null ? null : date.plusDays(1).atStartOfDay();
        String s = statut == null ? null : statut.name();
        return query("SELECT * FROM reservation WHERE (? IS NULL OR (date_heure >= ? AND date_heure < ?)) AND (? IS NULL OR statut = ?) ORDER BY date_heure DESC, id DESC LIMIT 500",
                debut, debut, fin, s, s);
    }
    public List<Reservation> actives(LocalDateTime debut, LocalDateTime fin) {
        return query("SELECT * FROM reservation WHERE statut IN ('EN_ATTENTE','CONFIRMEE') AND date_heure < ? AND date_heure > ?",
                fin, debut.minus(Reservation.DUREE));
    }
    public long creer(Reservation r) {
        return insert("INSERT INTO reservation (client_id, table_id, date_heure, nombre_personnes, statut, notes) VALUES (?,?,?,?,?,?)",
                r.clientId(), r.tableId(), r.dateHeure(), r.nombrePersonnes(), r.statut().name(), r.notes());
    }
    public void mettreAJour(Reservation r) {
        update("UPDATE reservation SET table_id = ?, statut = ? WHERE id = ?", r.tableId(), r.statut().name(), r.id());
    }
}
