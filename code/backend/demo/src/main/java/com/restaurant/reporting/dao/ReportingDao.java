package com.restaurant.reporting.dao;

import com.restaurant.core.Database;
import com.restaurant.reporting.dto.MargeDto;
import com.restaurant.reporting.dto.PerformanceEmployeDto;
import com.restaurant.reporting.dto.PointDto;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** Lecture seule : aucune requête de modification dans cette classe. */
public class ReportingDao {
    private static final String VENTES = "FROM ligne_commande lc JOIN commande c ON c.id = lc.commande_id JOIN produit p ON p.id = lc.produit_id "
            + "WHERE c.date_creation >= ? AND c.date_creation < ? AND c.statut <> 'ANNULEE' ";
    private static final String CA = "SUM(lc.quantite * lc.prix_unitaire_applique)";
    private final Database db;

    public ReportingDao(Database db) {
        this.db = db;
    }

    public List<PointDto> ventesParProduit(LocalDateTime d, LocalDateTime f) {
        return points("SELECT p.nom, " + CA + " " + VENTES + "GROUP BY p.id, p.nom ORDER BY 2 DESC", d, f);
    }

    public List<PointDto> ventesParCategorie(LocalDateTime d, LocalDateTime f) {
        return points("SELECT p.categorie, " + CA + " " + VENTES + "GROUP BY p.categorie ORDER BY 2 DESC",
                d, f);
    }

    public List<PointDto> commandesParMode(LocalDateTime d, LocalDateTime f) {
        return points("SELECT c.mode_consommation, COUNT(*) FROM commande c WHERE c.date_creation >= ? AND c.date_creation < ? "
                + "AND c.statut <> 'ANNULEE' GROUP BY c.mode_consommation", d, f);
    }

    public List<PointDto> paiementsParMode(LocalDateTime d, LocalDateTime f) {
        return points("SELECT mode_paiement, COALESCE(SUM(montant - COALESCE(montant_rembourse, 0)), 0) "
                + "FROM paiement WHERE date_paiement >= ? AND date_paiement < ? "
                + "AND statut IN ('VALIDE', 'PARTIELLEMENT_REMBOURSE', 'REMBOURSE') "
                + "GROUP BY mode_paiement "
                + "HAVING COALESCE(SUM(montant - COALESCE(montant_rembourse, 0)), 0) > 0 "
                + "ORDER BY 2 DESC", d, f);
    }

    public List<PointDto> topProduits(LocalDateTime d, LocalDateTime f, int limite) {
        return points("SELECT p.nom, SUM(lc.quantite) " + VENTES + "GROUP BY p.id, p.nom ORDER BY 2 DESC, p.nom LIMIT ?",
                d, f, limite);
    }

    /** Inclut les produits jamais vendus sur la période. */
    public List<PointDto> flopProduits(LocalDateTime d, LocalDateTime f, int limite) {
        return points("SELECT p.nom, COALESCE(v.q, 0) FROM produit p LEFT JOIN (SELECT lc.produit_id, SUM(lc.quantite) AS q FROM ligne_commande lc "
                + "JOIN commande c ON c.id = lc.commande_id WHERE c.date_creation >= ? AND c.date_creation < ? AND c.statut <> 'ANNULEE' "
                + "GROUP BY lc.produit_id) v ON v.produit_id = p.id ORDER BY COALESCE(v.q, 0), p.nom LIMIT ?",
                d, f, limite);
    }

    public List<PointDto> activiteParHeure(LocalDateTime d, LocalDateTime f) {
        return points("SELECT CONCAT(LPAD(h, 2, '0'), 'h'), n FROM (SELECT HOUR(c.date_creation) AS h, COUNT(*) AS n FROM commande c "
                + "WHERE c.date_creation >= ? AND c.date_creation < ? AND c.statut <> 'ANNULEE' GROUP BY h) t ORDER BY h",
                d, f);
    }

    public List<PointDto> consommationIngredients(LocalDateTime d, LocalDateTime f, int limite) {
        return points("SELECT i.designation, -SUM(m.quantite) FROM mouvement_stock m JOIN ingredient i ON i.id = m.ingredient_id "
                + "WHERE m.type = 'SORTIE_CONSOMMATION' AND m.date_mouvement >= ? AND m.date_mouvement < ? "
                + "GROUP BY i.id, i.designation ORDER BY 2 DESC LIMIT ?", d, f, limite);
    }

    public List<PerformanceEmployeDto> performancesEmployes(LocalDateTime d, LocalDateTime f) {
        return db.withConnection(c -> {
            try (PreparedStatement ps = c.prepareStatement("SELECT CONCAT(e.prenom, ' ', e.nom), COUNT(c.id), COALESCE(SUM(c.montant_total), 0) "
                    + "FROM commande c JOIN employe e ON e.id = c.employe_id WHERE c.date_creation >= ? AND c.date_creation < ? "
                    + "AND c.statut <> 'ANNULEE' GROUP BY e.id, e.prenom, e.nom ORDER BY 3 DESC")) {
                ps.setObject(1, d);
                ps.setObject(2, f);
                try (ResultSet rs = ps.executeQuery()) {
                    List<PerformanceEmployeDto> liste = new ArrayList<>();
                    while (rs.next()) liste.add(new PerformanceEmployeDto(rs.getString(1), rs.getLong(2),
                            rs.getDouble(3)));
                    return liste;
                }
            }
        });
    }

    /** Délai moyen en minutes, par catégorie de produit. */
    public List<PointDto> delaiPreparation(LocalDateTime d, LocalDateTime f) {
        return points("SELECT p.categorie, AVG(TIMESTAMPDIFF(MINUTE, lc.debut_preparation, lc.fin_preparation)) " + VENTES
                + "AND lc.debut_preparation IS NOT NULL AND lc.fin_preparation IS NOT NULL GROUP BY p.categorie",
                d, f);
    }

    public List<PointDto> delaiLivraison(LocalDateTime d, LocalDateTime f) {
        return points("SELECT 'Délai moyen de livraison (min)', COALESCE(AVG(TIMESTAMPDIFF(MINUTE, l.heure_depart, l.heure_remise)), 0) "
                + "FROM livraison l JOIN commande c ON c.id = l.commande_id WHERE c.date_creation >= ? AND c.date_creation < ? "
                + "AND l.statut = 'LIVREE' AND l.heure_depart IS NOT NULL AND l.heure_remise IS NOT NULL",
                d, f);
    }

    /** Renvoie {annulées, total}. */
    public long[] compterCommandes(LocalDateTime d, LocalDateTime f) {
        return db.withConnection(c -> {
            try (PreparedStatement ps = c.prepareStatement("SELECT COALESCE(SUM(statut = 'ANNULEE'), 0), COUNT(*) FROM commande WHERE date_creation >= ? AND date_creation < ?")) {
                ps.setObject(1, d);
                ps.setObject(2, f);
                try (ResultSet rs = ps.executeQuery()) {
                    rs.next();
                    return new long[] {
                        rs.getLong(1), rs.getLong(2)
                    };
                }
            }
        });
    }

    public List<PointDto> depensesApprovisionnement(LocalDateTime d, LocalDateTime f) {
        return points("SELECT f.raison_sociale, SUM(cf.montant_total) FROM commande_fournisseur cf JOIN fournisseur f ON f.id = cf.fournisseur_id "
                + "WHERE cf.date_creation >= ? AND cf.date_creation < ? AND cf.statut NOT IN ('BROUILLON', 'ANNULEE') "
                + "GROUP BY f.id, f.raison_sociale ORDER BY 2 DESC", d, f);
    }

    /** Coût de revient = somme (quantité de la recette x prix d'achat moyen des lots). */
    public List<MargeDto> marges(LocalDateTime d, LocalDateTime f) {
        return db.withConnection(c -> {
            try (PreparedStatement ps = c.prepareStatement("SELECT p.nom, " + CA + ", SUM(lc.quantite * COALESCE(cr.cout, 0)) " + VENTES.replace("WHERE",
                    "LEFT JOIN (SELECT r.produit_id, SUM(lr.quantite_necessaire * ia.prix_moyen) AS cout FROM recette r JOIN ligne_recette lr ON lr.recette_id = r.id "
                    + "JOIN (SELECT ingredient_id, AVG(prix_unitaire_achat) AS prix_moyen FROM lot_ingredient GROUP BY ingredient_id) ia "
                    + "ON ia.ingredient_id = lr.ingredient_id GROUP BY r.produit_id) cr ON cr.produit_id = p.id WHERE")
                    + "GROUP BY p.id, p.nom ORDER BY 2 DESC")) {
                ps.setObject(1, d);
                ps.setObject(2, f);
                try (ResultSet rs = ps.executeQuery()) {
                    List<MargeDto> liste = new ArrayList<>();
                    while (rs.next()) {
                        double ca = rs.getDouble(2), cout = rs.getDouble(3);
                        liste.add(new MargeDto(rs.getString(1), ca, cout, ca - cout, ca == 0 ? 0 : (ca - cout) / ca * 100));
                    }
                    return liste;
                }
            }
        });
    }

    private List<PointDto> points(String sql, Object... params) {
        return db.withConnection(c -> {
            try (PreparedStatement ps = c.prepareStatement(sql)) {
                for (int i = 0; i < params.length; i++) ps.setObject(i + 1, params[i]);
                try (ResultSet rs = ps.executeQuery()) {
                    List<PointDto> liste = new ArrayList<>();
                    while (rs.next()) liste.add(new PointDto(rs.getString(1), rs.getDouble(2)));
                    return liste;
                }
            }
        });
    }
}
