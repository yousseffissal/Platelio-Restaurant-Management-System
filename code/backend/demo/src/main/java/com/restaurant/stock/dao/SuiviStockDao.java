package com.restaurant.stock.dao;

import com.restaurant.core.Database;
import com.restaurant.core.RowMapper;
import com.restaurant.stock.dto.SuiviStockDtos.*;
import java.math.BigDecimal;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public final class SuiviStockDao {
    private final Database db;

    public SuiviStockDao(Database db) {
        this.db = db;
    }

    private <T> List<T> query(String sql, RowMapper<T> mapper, Object... args) {
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement(sql)) {
                for (int i = 0; i < args.length; i++) ps.setObject(i+1, args[i]);
                try (var rs = ps.executeQuery()) {
                    List<T> list = new ArrayList<>();
                    while (rs.next()) list.add(mapper.map(rs));
                    return list;
                }
            }
        });
    }

    private int update(String sql, Object... args) {
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement(sql)) {
                for (int i = 0; i < args.length; i++) ps.setObject(i+1, args[i]);
                return ps.executeUpdate();
            }
        });
    }

    public List<Lot> lotsActifs(LocalDate date) {
        return query("""
                SELECT l.id, l.ingredient_id, i.designation, i.unite_mesure, l.numero_lot, l.quantite_restante,
                    l.date_reception, l.date_peremption,
                    CASE WHEN (l.numero_lot LIKE 'AJUST-%' AND l.prix_unitaire_achat=0) OR l.prix_unitaire_achat < 0 THEN NULL ELSE l.prix_unitaire_achat END AS prix,
                    CASE WHEN l.date_peremption < ? THEN 'PERIME'
                         WHEN l.date_peremption <= ? THEN 'PROCHE'
                         ELSE 'VALIDE' END AS etat
                FROM lot_ingredient l JOIN ingredient i ON i.id=l.ingredient_id
                WHERE l.quantite_restante > 0
                ORDER BY i.designation, i.id, l.date_peremption IS NULL, l.date_peremption, l.id
                """, rs -> new Lot(rs.getLong("id"), rs.getLong("ingredient_id"), rs.getString("designation"),
                rs.getString("unite_mesure"), rs.getString("numero_lot"), rs.getBigDecimal("quantite_restante"),
                rs.getObject("date_reception", LocalDate.class), rs.getObject("date_peremption", LocalDate.class),
                rs.getBigDecimal("prix"), rs.getString("etat")), date, date.plusDays(3));
    }

    public List<Long> perimesVerrouilles(LocalDate date) {
        return query("SELECT id FROM lot_ingredient WHERE date_peremption < ? AND quantite_restante > 0 ORDER BY id FOR UPDATE",
                rs -> rs.getLong(1), date);
    }

    public Optional<Controle> controle(LocalDate date, boolean lock) {
        return query("""
                SELECT c.*, CONCAT(e.prenom,' ',e.nom) AS responsable
                FROM controle_stock_journalier c JOIN employe e ON e.id=c.employe_id
                WHERE c.date_controle=?
                """ + (lock ? " FOR UPDATE" : ""), rs -> new Controle(rs.getObject("date_controle", LocalDate.class),
                rs.getObject("confirme_le", LocalDateTime.class), rs.getLong("employe_id"), rs.getString("responsable"),
                rs.getString("observation")), date).stream().findFirst();
    }

    public void creerControle(LocalDate date, long employe, String observation) {
        update("INSERT INTO controle_stock_journalier(date_controle,confirme_le,employe_id,observation) VALUES (?,?,?,?)",
                date, LocalDateTime.now(), employe, observation);
    }

    public List<Controle> controles(LocalDate debut, LocalDate fin) {
        return query("""
                SELECT c.*, CONCAT(e.prenom,' ',e.nom) AS responsable
                FROM controle_stock_journalier c JOIN employe e ON e.id=c.employe_id
                WHERE c.date_controle BETWEEN ? AND ? ORDER BY c.date_controle DESC
                """, rs -> new Controle(rs.getObject("date_controle", LocalDate.class), rs.getObject("confirme_le",
                LocalDateTime.class),
                rs.getLong("employe_id"), rs.getString("responsable"), rs.getString("observation")), debut,
                fin);
    }

    public List<Prelevement> prelevements(long ligneId) {
        return query("""
                SELECT m.id,m.ingredient_id,i.designation,i.unite_mesure,l.id AS lot_id,l.numero_lot,-m.quantite AS q,l.date_peremption
                FROM mouvement_stock m JOIN ingredient i ON i.id=m.ingredient_id JOIN lot_ingredient l ON l.id=m.lot_id
                WHERE m.ligne_commande_id=? AND m.type='SORTIE_CONSOMMATION' AND m.quantite<0
                ORDER BY m.ingredient_id,l.date_peremption IS NULL,l.date_peremption,l.id,m.id
                """, rs -> new Prelevement(rs.getLong("id"), rs.getLong("ingredient_id"), rs.getString("designation"),
                rs.getString("unite_mesure"), rs.getLong("lot_id"), rs.getString("numero_lot"), rs.getBigDecimal("q"),
                rs.getObject("date_peremption", LocalDate.class)), ligneId);
    }

    private static final String COUT = "(-CAST(m.quantite AS DECIMAL(24,6))*m.prix_unitaire_snapshot)";
    private static final String PERTES = "(m.type IN ('SORTIE_PERTE','SORTIE_PEREMPTION') OR m.type='AJUSTEMENT')";
    private static final String SORTIES = "(m.type='SORTIE_CONSOMMATION' OR " + PERTES + ")";

    public List<Perte> pertes(LocalDate debut, LocalDate fin) {
        return query("""
                SELECT m.id,m.ingredient_id,i.designation,i.unite_mesure,m.lot_id,l.numero_lot,
                COALESCE(m.categorie_perte,CASE WHEN m.type='SORTIE_PEREMPTION' THEN 'PEREMPTION'
                    WHEN m.type='AJUSTEMENT' THEN 'ECART_INVENTAIRE' ELSE 'AUTRE' END) AS categorie,
                -m.quantite AS q,m.prix_unitaire_snapshot,
                """+COUT+"""
                 AS montant,m.motif,m.date_mouvement,CONCAT(e.prenom,' ',e.nom) AS responsable
                FROM mouvement_stock m JOIN ingredient i ON i.id=m.ingredient_id
                LEFT JOIN lot_ingredient l ON l.id=m.lot_id LEFT JOIN employe e ON e.id=m.employe_id
                WHERE m.quantite<0 AND
                """+PERTES+"""
                 AND m.date_mouvement>=? AND m.date_mouvement<?
                ORDER BY m.date_mouvement DESC,m.id DESC
                """, rs -> new Perte(rs.getLong("id"), rs.getLong("ingredient_id"), rs.getString("designation"),
                rs.getString("unite_mesure"), rs.getObject("lot_id", Long.class), rs.getString("numero_lot"),
                rs.getString("categorie"), rs.getBigDecimal("q"), rs.getBigDecimal("prix_unitaire_snapshot"),
                rs.getBigDecimal("montant"), rs.getString("motif"), rs.getObject("date_mouvement", LocalDateTime.class),
                rs.getString("responsable")), debut.atStartOfDay(), fin.plusDays(1).atStartOfDay());
    }

    private static final String CHARGES = """
            SELECT c.*, CONCAT(e.prenom,' ',e.nom) AS responsable, CONCAT(a.prenom,' ',a.nom) AS annule_nom
            FROM charge_exploitation c JOIN employe e ON e.id=c.employe_id
            LEFT JOIN employe a ON a.id=c.annule_par
            """;

    private static Charge charge(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new Charge(rs.getLong("id"), rs.getString("reference"), rs.getObject("date_charge", LocalDate.class),
                rs.getString("categorie"), rs.getString("libelle"), rs.getBigDecimal("montant"), rs.getString("responsable"),
                rs.getObject("annule_le", LocalDateTime.class), rs.getString("annule_nom"), rs.getString("motif_annulation"));
    }

    public List<Charge> charges(LocalDate debut, LocalDate fin) {
        return query(CHARGES+" WHERE c.date_charge BETWEEN ? AND ? ORDER BY c.date_charge DESC,c.id DESC",
                SuiviStockDao::charge, debut, fin);
    }

    public Optional<Charge> chargeReference(String ref) {
        return query(CHARGES+" WHERE c.reference=?", SuiviStockDao::charge, ref).stream().findFirst();
    }

    public Optional<Charge> chargeId(long id) {
        return query(CHARGES+" WHERE c.id=?", SuiviStockDao::charge, id).stream().findFirst();
    }

    public long creerCharge(NouvelleCharge q, long responsable) {
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement("""
                    INSERT INTO charge_exploitation(reference,date_charge,categorie,libelle,montant,employe_id,enregistre_le)
                    VALUES (?,?,?,?,?,?,?)
                    """, Statement.RETURN_GENERATED_KEYS)) {
                ps.setString(1, q.reference());
                ps.setObject(2, q.date());
                ps.setString(3, q.categorie());
                ps.setString(4, q.libelle());
                ps.setBigDecimal(5, q.montant());
                ps.setLong(6, responsable);
                ps.setObject(7, LocalDateTime.now());
                ps.executeUpdate();
                try (var keys = ps.getGeneratedKeys()) {
                    if (!keys.next()) throw new java.sql.SQLException("Charge non créée");
                    return keys.getLong(1);
                }
            }
        });
    }

    public boolean annulerCharge(long id, long employe, String motif) {
        return update("UPDATE charge_exploitation SET annule_le=?,annule_par=?,motif_annulation=? WHERE id=? AND annule_le IS NULL",
                LocalDateTime.now(), employe, motif, id) == 1;
    }

    public List<ManqueValorisation> prixManquants(LocalDate debut, LocalDate fin) {
        return query("""
                SELECT m.lot_id,l.numero_lot,m.ingredient_id,i.designation,i.unite_mesure,COUNT(*) AS n,-SUM(m.quantite) AS q
                FROM mouvement_stock m JOIN ingredient i ON i.id=m.ingredient_id LEFT JOIN lot_ingredient l ON l.id=m.lot_id
                WHERE m.quantite<0 AND m.prix_unitaire_snapshot IS NULL AND
                """+SORTIES+"""
                 AND m.date_mouvement>=? AND m.date_mouvement<?
                GROUP BY m.lot_id,l.numero_lot,m.ingredient_id,i.designation,i.unite_mesure ORDER BY i.designation,l.numero_lot
                """, rs -> new ManqueValorisation(rs.getObject("lot_id", Long.class), rs.getString("numero_lot"),
                rs.getLong("ingredient_id"), rs.getString("designation"), rs.getString("unite_mesure"), rs.getLong("n"),
                rs.getBigDecimal("q")),
                debut.atStartOfDay(), fin.plusDays(1).atStartOfDay());
    }

    public boolean valoriserLot(long id, BigDecimal prix) {
        // L'UPDATE verrouille le lot ; aucun prix déjà connu n'est écrasé.
        int n = update("""
                UPDATE lot_ingredient SET prix_unitaire_achat=?
                WHERE id=? AND (prix_unitaire_achat IS NULL OR prix_unitaire_achat<0 OR
                    (numero_lot LIKE 'AJUST-%' AND prix_unitaire_achat=0))
                """, prix, id);
        if (n != 1) return false;
        // Rattrapage des seules valorisations manquantes. Les coûts connus restent inchangés.
        update("UPDATE mouvement_stock SET prix_unitaire_snapshot=? WHERE lot_id=? AND prix_unitaire_snapshot IS NULL",
                prix, id);
        return true;
    }

    public record Montants(String mois, BigDecimal recettes, BigDecimal consommation, BigDecimal pertes,
            BigDecimal charges, long inconnus) {}

    public List<Montants> montants(LocalDate debut, LocalDate fin) {
        // Trois agrégats indépendants : les jointures multiples ne peuvent pas dupliquer les recettes / coûts.
        String sql = """
                SELECT mois,SUM(recettes) AS recettes,SUM(consommation) AS consommation,
                SUM(pertes) AS pertes,SUM(charges) AS charges,SUM(inconnus) AS inconnus
                FROM (
                    SELECT DATE_FORMAT(v.date_jour,'%Y-%m') AS mois,SUM(v.montant) AS recettes,
                        0 AS consommation,0 AS pertes,0 AS charges,0 AS inconnus
                    FROM v_caisse_recettes v
                    WHERE v.date_jour BETWEEN ? AND ? GROUP BY DATE_FORMAT(v.date_jour,'%Y-%m')
                    UNION ALL
                    SELECT DATE_FORMAT(m.date_mouvement,'%Y-%m'),0,
                       COALESCE(SUM(CASE WHEN m.type='SORTIE_CONSOMMATION' THEN
                """+COUT+"""
                         ELSE 0 END),0),
                       COALESCE(SUM(CASE WHEN
                """+PERTES+" THEN "+COUT+"""
                         ELSE 0 END),0),0,
                       SUM(CASE WHEN m.prix_unitaire_snapshot IS NULL THEN 1 ELSE 0 END)
                    FROM mouvement_stock m WHERE m.quantite<0 AND
                """+SORTIES+"""
                       AND m.date_mouvement>=? AND m.date_mouvement<?
                    GROUP BY DATE_FORMAT(m.date_mouvement,'%Y-%m')
                    UNION ALL
                    SELECT DATE_FORMAT(date_charge,'%Y-%m'),0,0,0,SUM(montant),0
                    FROM charge_exploitation WHERE annule_le IS NULL AND date_charge BETWEEN ? AND ?
                    GROUP BY DATE_FORMAT(date_charge,'%Y-%m')
                ) b GROUP BY mois ORDER BY mois
                """;
        return query(sql, rs -> new Montants(rs.getString("mois"), rs.getBigDecimal("recettes"), rs.getBigDecimal("consommation"),
                rs.getBigDecimal("pertes"), rs.getBigDecimal("charges"), rs.getLong("inconnus")),
                debut, fin, debut.atStartOfDay(), fin.plusDays(1).atStartOfDay(), debut, fin);
    }
}
