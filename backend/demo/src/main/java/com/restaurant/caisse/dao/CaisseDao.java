package com.restaurant.caisse.dao;

import com.restaurant.caisse.dto.CaisseDtos.*;
import com.restaurant.core.Database;
import com.restaurant.core.PageResult;
import com.restaurant.core.RowMapper;
import java.math.BigDecimal;
import java.sql.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public final class CaisseDao {
    private final Database db;
    public CaisseDao(Database db) { this.db = db; }

    private <T> List<T> query(String sql, RowMapper<T> mapper, Object... args) {
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement(sql)) {
                bind(ps, args);
                try (var rs = ps.executeQuery()) {
                    List<T> result = new ArrayList<>();
                    while (rs.next()) result.add(mapper.map(rs));
                    return result;
                }
            }
        });
    }
    private static void bind(PreparedStatement ps, Object... args) throws SQLException {
        for (int i = 0; i < args.length; i++) ps.setObject(i + 1, args[i]);
    }
    private long count(String sql, Object... args) {
        return query(sql, rs -> rs.getLong(1), args).get(0);
    }

    private static final String MONTANT_DU =
            "GREATEST(COALESCE(f.montant_net_a_payer - f.montant_paye, c.montant_total), 0)";
    private static final String DUES = """
            FROM commande c
            JOIN livraison l ON l.commande_id = c.id
            LEFT JOIN facture f ON f.commande_id = c.id
            WHERE c.statut = 'LIVREE' AND c.mode_consommation = 'LIVRAISON'
              AND l.statut = 'LIVREE' AND l.employe_id IS NOT NULL
              AND (f.id IS NULL OR f.statut NOT IN ('ANNULEE', 'REMBOURSEE'))
            """;

    private static CommandeDue due(ResultSet rs) throws SQLException {
        return new CommandeDue(rs.getLong("id"), rs.getString("numero_unique"),
                rs.getObject("date_creation", LocalDateTime.class),
                rs.getObject("heure_remise", LocalDateTime.class), rs.getString("mode_consommation"),
                rs.getBigDecimal("montant_du"));
    }
    public List<LivreurDue> livreurs() {
        // Pas de filtre sur la date ou l'activité de l'employé : toute remise impayée reste visible.
        return query("""
                SELECT l.employe_id, CONCAT(e.prenom, ' ', e.nom) AS nom,
                       COUNT(*) AS nombre, SUM(
                """ + MONTANT_DU + """
                ) AS total
                FROM commande c
                JOIN livraison l ON l.commande_id = c.id
                JOIN employe e ON e.id = l.employe_id
                LEFT JOIN facture f ON f.commande_id = c.id
                WHERE c.statut = 'LIVREE' AND c.mode_consommation = 'LIVRAISON' AND l.statut = 'LIVREE'
                  AND (f.id IS NULL OR f.statut NOT IN ('ANNULEE', 'REMBOURSEE'))
                GROUP BY l.employe_id, e.prenom, e.nom ORDER BY e.nom, e.prenom, l.employe_id
                """, rs -> new LivreurDue(rs.getLong("employe_id"), rs.getString("nom"),
                        rs.getLong("nombre"), rs.getBigDecimal("total")));
    }
    public List<CommandeDue> commandesLivreur(long id, boolean verrouiller) {
        return query("SELECT c.id, c.numero_unique, c.date_creation, c.mode_consommation, "
                + MONTANT_DU + " AS montant_du, l.heure_remise "
                + DUES + " AND l.employe_id = ? "
                + (verrouiller ? " ORDER BY c.id FOR UPDATE" : " ORDER BY c.date_creation, c.id"),
                CaisseDao::due, id);
    }

    public boolean existePourCommande(long commandeId) {
        return count("SELECT COUNT(*) FROM encaissement_commande WHERE commande_id = ?", commandeId) > 0;
    }

    public long creerRecu(LocalDate jour, LocalDateTime date, long caissier, Long livreur, BigDecimal montant) {
        return creerRecu(jour, date, caissier, livreur, montant, null);
    }

    public long creerRecu(LocalDate jour, LocalDateTime date, long caissier, Long livreur,
                          BigDecimal montant, String modePaiement) {
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement("""
                    INSERT INTO caisse_journaliere(date_jour) VALUES (?)
                    ON DUPLICATE KEY UPDATE date_jour = date_jour
                    """)) {
                ps.setObject(1, jour); ps.executeUpdate();
            }
            try (var ps = c.prepareStatement("""
                    INSERT INTO encaissement(date_jour,date_encaissement,caissier_id,livreur_id,montant_recu,mode_paiement)
                    VALUES (?,?,?,?,?,?)
                    """, Statement.RETURN_GENERATED_KEYS)) {
                bind(ps, jour, date, caissier, livreur, montant, modePaiement); ps.executeUpdate();
                try (var rs = ps.getGeneratedKeys()) {
                    if (!rs.next()) throw new SQLException("Reçu non créé");
                    return rs.getLong(1);
                }
            }
        });
    }
    public void ajouterCommande(long recu, CommandeDue commande) {
        db.withConnection(c -> {
            try (var ps = c.prepareStatement("""
                    INSERT INTO encaissement_commande(commande_id,encaissement_id,montant,mode_consommation)
                    VALUES (?,?,?,?)
                    """)) {
                bind(ps, commande.id(), recu, commande.montant(), commande.mode());
                ps.executeUpdate();
            }
            return null;
        });
    }

    public void ajusterRemboursement(long commandeId, BigDecimal montantRembourse) {
        db.withConnection(c -> {
            Long encaissementId = null;
            try (var ps = c.prepareStatement(
                    "SELECT encaissement_id FROM encaissement_commande WHERE commande_id = ? FOR UPDATE")) {
                ps.setLong(1, commandeId);
                try (var rs = ps.executeQuery()) {
                    if (rs.next()) encaissementId = rs.getLong(1);
                }
            }
            if (encaissementId == null) return null;
            try (var ps = c.prepareStatement(
                    "UPDATE encaissement_commande SET montant = GREATEST(0, montant - ?) WHERE commande_id = ?")) {
                ps.setBigDecimal(1, montantRembourse);
                ps.setLong(2, commandeId);
                ps.executeUpdate();
            }
            try (var ps = c.prepareStatement(
                    "UPDATE encaissement SET montant_recu = GREATEST(0, montant_recu - ?) WHERE id = ?")) {
                ps.setBigDecimal(1, montantRembourse);
                ps.setLong(2, encaissementId);
                ps.executeUpdate();
            }
            return null;
        });
    }

    public void ajusterReencaissement(long commandeId, BigDecimal montantAjoute, BigDecimal plafondNet) {
        db.withConnection(c -> {
            Long encaissementId = null;
            BigDecimal actuel = BigDecimal.ZERO;
            try (var ps = c.prepareStatement(
                    "SELECT encaissement_id, montant FROM encaissement_commande WHERE commande_id = ? FOR UPDATE")) {
                ps.setLong(1, commandeId);
                try (var rs = ps.executeQuery()) {
                    if (rs.next()) {
                        encaissementId = rs.getLong(1);
                        actuel = rs.getBigDecimal(2);
                    }
                }
            }
            if (encaissementId == null) return null;
            BigDecimal nouveau = actuel.add(montantAjoute).min(plafondNet);
            BigDecimal delta = nouveau.subtract(actuel);
            if (delta.signum() <= 0) return null;
            try (var ps = c.prepareStatement(
                    "UPDATE encaissement_commande SET montant = ? WHERE commande_id = ?")) {
                ps.setBigDecimal(1, nouveau);
                ps.setLong(2, commandeId);
                ps.executeUpdate();
            }
            try (var ps = c.prepareStatement(
                    "UPDATE encaissement SET montant_recu = montant_recu + ? WHERE id = ?")) {
                ps.setBigDecimal(1, delta);
                ps.setLong(2, encaissementId);
                ps.executeUpdate();
            }
            return null;
        });
    }

    private static final String AGREGAT = """
            SELECT j.date_jour, COUNT(ec.commande_id) AS nombre,
              COALESCE(SUM(ec.montant),0) AS total,
              COALESCE(SUM(CASE WHEN ec.mode_consommation='SUR_PLACE' THEN ec.montant ELSE 0 END),0) AS sur_place,
              COALESCE(SUM(CASE WHEN ec.mode_consommation='A_EMPORTER' THEN ec.montant ELSE 0 END),0) AS a_emporter,
              COALESCE(SUM(CASE WHEN ec.mode_consommation='LIVRAISON' THEN ec.montant ELSE 0 END),0) AS livraison
            FROM caisse_journaliere j
            LEFT JOIN encaissement e ON e.date_jour = j.date_jour
            LEFT JOIN encaissement_commande ec ON ec.encaissement_id = e.id
            """;
    private static Jour jour(ResultSet rs) throws SQLException {
        return new Jour(rs.getObject("date_jour", LocalDate.class), rs.getLong("nombre"),
                rs.getBigDecimal("total"), rs.getBigDecimal("sur_place"),
                rs.getBigDecimal("a_emporter"), rs.getBigDecimal("livraison"));
    }
    public PageResult<Jour> jours(int page, int taille) {
        long total = count("SELECT COUNT(*) FROM caisse_journaliere");
        return new PageResult<>(query(AGREGAT + " GROUP BY j.date_jour ORDER BY j.date_jour DESC LIMIT ? OFFSET ?",
                CaisseDao::jour, taille, (page-1)*taille), page, taille, total);
    }
    public Jour jour(LocalDate date) {
        var result = query(AGREGAT + " WHERE j.date_jour = ? GROUP BY j.date_jour", CaisseDao::jour, date);
        return result.isEmpty() ? new Jour(date, 0, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO) : result.get(0);
    }
    public PageResult<CommandeEncaissee> detailJour(LocalDate date, int page, int taille) {
        String from = """
                FROM encaissement_commande ec JOIN encaissement e ON e.id = ec.encaissement_id
                JOIN commande c ON c.id = ec.commande_id
                JOIN employe ca ON ca.id = e.caissier_id
                LEFT JOIN employe li ON li.id = e.livreur_id
                WHERE e.date_jour = ?
                """;
        long total = count("SELECT COUNT(*) " + from, date);
        return new PageResult<>(query("""
                SELECT c.id, c.numero_unique, ec.mode_consommation, ec.montant, e.id AS recu,
                  e.date_encaissement, e.caissier_id, CONCAT(ca.prenom,' ',ca.nom) AS caissier,
                  e.livreur_id, CONCAT(li.prenom,' ',li.nom) AS livreur
                """ + from + " ORDER BY e.date_encaissement DESC, c.id DESC LIMIT ? OFFSET ?",
                rs -> new CommandeEncaissee(rs.getLong("id"), rs.getString("numero_unique"),
                        rs.getString("mode_consommation"), rs.getBigDecimal("montant"), rs.getLong("recu"),
                        rs.getObject("date_encaissement", LocalDateTime.class), rs.getLong("caissier_id"),
                        rs.getString("caissier"), rs.getObject("livreur_id", Long.class), rs.getString("livreur")),
                date, taille, (page-1)*taille), page, taille, total);
    }
}
