package com.restaurant.salle.service;

import com.restaurant.core.Database;
import com.restaurant.core.exception.*;
import com.restaurant.salle.dao.TableDao;
import com.restaurant.salle.model.*;
import java.math.BigDecimal;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.*;

/** Une occupation physique, distincte du règlement et du planning. */
/** Suit l’occupation physique d’une table, indépendamment du paiement. */
public final class VisiteService {
    private VisiteService() {}

    public record CommandeVisite(long id, String numeroUnique, String statut, String statutFacture,
            BigDecimal total, BigDecimal paye, BigDecimal reste, boolean encaissee, boolean annulee) {}

    public record Visite(long id, long tableId, Long reservationId, LocalDateTime debut, boolean reprise) {}

    public record Synthese(long id, Long reservationId, LocalDateTime debut, boolean reprise,
            List<CommandeVisite> commandes, BigDecimal total, BigDecimal paye, BigDecimal reste,
            boolean liberable, boolean commandePossible, String motif) {}

    static Visite active(Database db, long tableId) {
        return db.withConnection(c -> {
            try (var p = c.prepareStatement("SELECT id,table_id,reservation_id,debut,reprise FROM visite_table WHERE active_table_id=?")) {
                p.setLong(1, tableId);
                try (var r = p.executeQuery()) {
                    return r.next() ? new Visite(r.getLong(1), r.getLong(2), r.getObject(3, Long.class), r.getObject(4,
                            LocalDateTime.class), r.getBoolean(5)): null;
                }
            }
        });
    }

    /** Appeler sous le verrou salle et table; la contrainte UNIQUE protège aussi les accès concurrents. */
    static long ouvrir(Database db, long tableId, Long reservationId) {
        if (active(db, tableId) != null) throw new BusinessException("Une visite est déjà ouverte sur cette table");
        return db.withConnection(c -> {
            try (var p = c.prepareStatement("INSERT INTO visite_table(table_id,reservation_id,active_table_id,debut,reprise) VALUES(?,?,?,CURRENT_TIMESTAMP,FALSE)",
                    Statement.RETURN_GENERATED_KEYS)) {
                p.setLong(1, tableId);
                p.setObject(2, reservationId);
                p.setLong(3, tableId);
                p.executeUpdate();
                try (var r = p.getGeneratedKeys()) {
                    if (!r.next()) throw new java.sql.SQLException("Identifiant de visite manquant");
                    return r.getLong(1);
                }
            }
        });
    }

    static boolean commandeExistante(Database db, long id) {
        return SalleCycle.existe(db, "SELECT id FROM commande WHERE visite_table_id=? AND statut<>'ANNULEE'",
                id);
    }

    private static List<CommandeVisite> commandes(Database db, long id, boolean verrou) {
        return db.withConnection(c -> {
            try (var p = c.prepareStatement("""
            SELECT c.id,c.numero_unique,c.statut,c.montant_total,
                   f.statut AS statut_facture,f.montant_net_a_payer,f.montant_paye,
                   ec.commande_id AS recu
            FROM commande c LEFT JOIN facture f ON f.commande_id=c.id
            LEFT JOIN encaissement_commande ec ON ec.commande_id=c.id
            WHERE c.visite_table_id=? ORDER BY c.date_creation,c.id
            """+(verrou ? " FOR UPDATE" : ""))) {
                p.setLong(1, id);
                try (var r = p.executeQuery()) {
                    List<CommandeVisite> items = new ArrayList<>();
                    while (r.next()) {
                        String statut = r.getString("statut"), facture = r.getString("statut_facture");
                        boolean annulee = "ANNULEE".equals(statut);
                        BigDecimal net = r.getBigDecimal("montant_net_a_payer"), paye = r.getBigDecimal("montant_paye");
                        if (net == null) net = r.getBigDecimal("montant_total");
                        if (paye == null) paye = BigDecimal.ZERO;
                        boolean soldee = "TERMINEE".equals(statut) && "PAYEE".equals(facture) && paye.compareTo(net) == 0 && r.getObject("recu") != null;
                        items.add(new CommandeVisite(r.getLong("id"), r.getString("numero_unique"), statut,
                                facture, net, paye, net.subtract(paye).max(BigDecimal.ZERO), soldee, annulee));
                    }
                    return List.copyOf(items);
                }
            }
        });
    }

    static Synthese synthese(Database db, Visite v, BigDecimal fraisReservation) {
        return synthese(db, v, fraisReservation, false);
    }

    private static Synthese synthese(Database db, Visite v, BigDecimal fraisReservation, boolean verrou) {
        if (v == null) return null;
        List<CommandeVisite> orders = commandes(db, v.id(), verrou);
        var valides = orders.stream().filter(o -> !o.annulee()).toList();
        BigDecimal total = valides.stream().map(CommandeVisite::total).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal paye = valides.stream().map(CommandeVisite::paye).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal reste = valides.stream().map(CommandeVisite::reste).reduce(BigDecimal.ZERO, BigDecimal::add);
        boolean fraisDus = fraisReservation.signum()>0 && valides.isEmpty();
        if (fraisDus) {
            total = total.add(fraisReservation);
            reste = reste.add(fraisReservation);
        }
        boolean annulationsReglees = orders.stream().filter(CommandeVisite::annulee).allMatch(o -> o.paye().signum() == 0);
        boolean libre = !fraisDus && annulationsReglees && valides.stream().allMatch(CommandeVisite::encaissee);
        String motif = libre ? (valides.isEmpty() ? (v.reprise() ? "Occupation reprise : vérifier le départ" : "Aucun montant à encaisser") : "Encaissement confirmé") :
                fraisDus ? "Frais de réservation à encaisser" : !annulationsReglees ? "Annulation avec paiement à vérifier" : "Commandes à terminer et à encaisser";
        return new Synthese(v.id(), v.reservationId(), v.debut(), v.reprise(), orders, total, paye, reste,
                libre,
                v.reservationId() != null && valides.isEmpty(), motif);
    }

    /** Verrouille les commandes avant de vérifier les factures/reçus : aucune mutation financière ici. */
    static void fermer(Database db, Visite v, BigDecimal fraisReservation) {
        if (v == null) throw new BusinessException("Aucune visite active");
        db.withConnection(c -> {
            try (var p = c.prepareStatement("SELECT id FROM commande WHERE visite_table_id=? ORDER BY id FOR UPDATE")) {
                p.setLong(1, v.id());
                try (var r = p.executeQuery()) {
                    while (r.next()) {}
                    return null;
                }
            }
        });
        // Lecture verrouillante des factures, même après une lecture antérieure (MySQL REPEATABLE READ).
        db.withConnection(c -> {
            try (var p = c.prepareStatement("SELECT f.id FROM facture f JOIN commande c ON c.id=f.commande_id WHERE c.visite_table_id=? ORDER BY f.id FOR UPDATE")) {
                p.setLong(1, v.id());
                try (var r = p.executeQuery()) {
                    while (r.next()) {}
                    return null;
                }
            }
        });
        if (SalleCycle.commandesActives(db, v.tableId())) throw new BusinessException("Encaissez toutes les commandes avant le départ");
        var s = synthese(db, v, fraisReservation, true);
        if (!s.liberable()) throw new BusinessException(s.motif());
        db.withConnection(c -> {
            try (var p = c.prepareStatement("UPDATE visite_table SET active_table_id=NULL,fin=CURRENT_TIMESTAMP WHERE id=? AND active_table_id=?")) {
                p.setLong(1, v.id());
                p.setLong(2, v.tableId());
                if (p.executeUpdate() != 1) throw new BusinessException("Visite déjà terminée");
                return null;
            }
        });
        new TableDao(db).changerStatut(v.tableId(), StatutTable.LIBRE);
    }
}
