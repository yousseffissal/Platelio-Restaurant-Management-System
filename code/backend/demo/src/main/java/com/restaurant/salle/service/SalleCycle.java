package com.restaurant.salle.service;

import com.restaurant.core.Database;
import com.restaurant.core.exception.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Traite le cycle temporel des réservations et des occupations. */
public final class SalleCycle {
    private SalleCycle() {}

    public static BigDecimal verrouiller(Database db) {
        return db.withConnection(c -> {
            try (var p = c.prepareStatement("SELECT prix_personne FROM salle_tarif WHERE id=1 FOR UPDATE");var r = p.executeQuery()) {
                if (!r.next()) throw new BusinessException("Tarif de réservation absent");
                return r.getBigDecimal(1);
            }
        });
    }

    public static BigDecimal tarif(Database db) {
        return db.withConnection(c -> {
            try (var p = c.prepareStatement("SELECT prix_personne FROM salle_tarif WHERE id=1");var r = p.executeQuery()) {
                r.next();
                return r.getBigDecimal(1);
            }
        });
    }

    public static void modifierTarif(Database db, BigDecimal prix) {
        verifierPrix(prix);
        db.runInTransaction(() -> {
            verrouiller(db);
            db.withConnection(c -> {
                try (var p = c.prepareStatement("UPDATE salle_tarif SET prix_personne=? WHERE id=1")) {
                    p.setBigDecimal(1, prix);
                    p.executeUpdate();
                    return null;
                }
            });
        });
    }

    public static void verifierPrix(BigDecimal prix) {
        if (prix == null || prix.signum()<0 || prix.scale()>2 || prix.compareTo(new BigDecimal("999999.99"))>0) throw new ValidationException("Tarif invalide");
    }

    public static void expirer(Database db) {
        db.withConnection(c -> {
            try (var p = c.prepareStatement("UPDATE reservation SET statut='NON_HONOREE' WHERE statut IN ('EN_ATTENTE','CONFIRMEE') AND date_heure <= ?")) {
                p.setObject(1, LocalDateTime.now().minusMinutes(15));
                p.executeUpdate();
            }
            // Arrivé mais jamais installé : conserver la présence enregistrée dans arrivee_at et le journal.
            try (var p = c.prepareStatement("UPDATE reservation SET statut='NON_HONOREE' WHERE statut='ARRIVEE' AND date_heure <= ?")) {
                p.setObject(1, LocalDateTime.now().minusHours(2));
                p.executeUpdate();
            }
            return null;
        });
    }

    public static boolean existe(Database db, String sql, long id) {
        return db.withConnection(c -> {
            try (var p = c.prepareStatement(sql)) {
                p.setLong(1, id);
                try (var r = p.executeQuery()) {
                    return r.next();
                }
            }
        });
    }

    public static boolean reservationsActives(Database db, long table) {
        return existe(db, "SELECT id FROM reservation WHERE table_id=? AND statut IN ('EN_ATTENTE','CONFIRMEE','ARRIVEE','HONOREE')",
                table);
    }

    // Une occupation héritée sans visite enregistrée ne permet pas de nouvelles réservations.
    public static boolean peutReserver(Database db, com.restaurant.salle.model.TableRestaurant t) {
        if (!t.reservable() || t.statut() == com.restaurant.salle.model.StatutTable.HORS_SERVICE) return false;
        return (t.statut() != com.restaurant.salle.model.StatutTable.OCCUPEE && !commandesActives(db, t.id())) || existe(db,
                "SELECT id FROM reservation WHERE table_id=? AND statut='HONOREE'", t.id());
    }

    public static boolean commandesActives(Database db, long table) {
        return existe(db, "SELECT id FROM commande WHERE table_id=? AND statut NOT IN ('TERMINEE','ANNULEE')",
                table);
    }
}
