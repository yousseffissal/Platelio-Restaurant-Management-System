package com.restaurant.facturation.service;

import com.restaurant.catalogue.dao.PromotionProduitDao;
import com.restaurant.core.Database;
import com.restaurant.core.DataAccessException;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.personnel.service.JournalService;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Administration des codes utilisables sur la facture, indépendamment des offres produit. */
/** Gère les règles d’application des promotions globales. */
public class PromotionGlobaleService {
    public record Demande(String code, String libelle, BigDecimal pourcentageRemise,
            String debut, String fin, Boolean active) {}

    public record Promotion(long id, String code, String libelle, BigDecimal pourcentageRemise,
            String debut, String fin, boolean active, String statut,
            long utilisations, BigDecimal totalRemises) {}

    private record Valeurs(String code, String libelle, BigDecimal remise,
            LocalDateTime debut, LocalDateTime fin, boolean active) {}

    private static final String GLOBAL = """
            p.supprimee=FALSE AND p.code NOT LIKE ? AND NOT EXISTS
            (SELECT 1 FROM produit_promotion pp WHERE pp.promotion_id = p.id)
            """;
    private static final String SELECT = """
            SELECT p.*, CASE WHEN NOT p.active THEN 'INACTIVE'
              WHEN p.debut > CURRENT_TIMESTAMP THEN 'PLANIFIEE'
              WHEN p.fin < CURRENT_TIMESTAMP THEN 'EXPIREE' ELSE 'ACTIVE' END AS etat,
              COALESCE(f.nb,0) AS nb, COALESCE(f.remises,0) AS remises
            FROM promotion p LEFT JOIN (
              SELECT promotion_id, COUNT(*) AS nb, SUM(montant_remises) AS remises
              FROM facture WHERE statut NOT IN ('ANNULEE','REMBOURSEE')
              GROUP BY promotion_id
            ) f ON f.promotion_id = p.id WHERE
            """ + GLOBAL;
    private final Database db;
    private final JournalService journal;

    public PromotionGlobaleService(Database db, JournalService journal) {
        this.db = db;
        this.journal = journal;
    }

    public List<Promotion> lister() {
        return lire(null);
    }

    private List<Promotion> lire(Long id) {
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement(SELECT + (id == null ? "" : " AND p.id = ?") + " ORDER BY p.id DESC")) {
                ps.setString(1, PromotionProduitDao.CODE_PREFIX + "%");
                if (id != null) ps.setLong(2, id);
                try (var rs = ps.executeQuery()) {
                    var result = new ArrayList<Promotion>();
                    while (rs.next()) {
                        var fin = rs.getTimestamp("fin");
                        result.add(new Promotion(rs.getLong("id"), rs.getString("code"),
                                rs.getString("libelle"), rs.getBigDecimal("pourcentage_remise"),
                                rs.getTimestamp("debut").toLocalDateTime().toString(),
                                fin == null ? null : fin.toLocalDateTime().toString(),
                                rs.getBoolean("active"), rs.getString("etat"), rs.getLong("nb"),
                                rs.getBigDecimal("remises")));
                    }
                    return result;
                }
            }
        });
    }

    public Promotion enregistrer(Long id, Demande demande, long auteur) {
        Valeurs v = valider(demande);
        try {
            return db.inTransaction(() -> {
                long cible = db.withConnection(c -> {
                    if (id != null) {
                        // Le code existant reste stable pour les factures historiques.
                        try (var ps = c.prepareStatement("SELECT p.code FROM promotion p WHERE " + GLOBAL + " AND p.id = ? FOR UPDATE")) {
                            ps.setString(1, PromotionProduitDao.CODE_PREFIX + "%");
                            ps.setLong(2, id);
                            try (var rs = ps.executeQuery()) {
                                if (!rs.next()) throw new NotFoundException("Promotion globale introuvable");
                                if (!rs.getString(1).equals(v.code()))
                                    throw new ValidationException("Le code d'une promotion existante ne peut pas être modifié");
                            }
                        }
                    }
                    String sql = id == null
                            ? "INSERT INTO promotion(code,libelle,pourcentage_remise,quantite_min,debut,fin,active) VALUES (?,?,?,1,?,?,?)"
                            : "UPDATE promotion SET code=?,libelle=?,pourcentage_remise=?,debut=?,fin=?,active=? WHERE id=?";
                    try (var ps = c.prepareStatement(sql, java.sql.Statement.RETURN_GENERATED_KEYS)) {
                        ps.setString(1, v.code());
                        ps.setString(2, v.libelle());
                        ps.setBigDecimal(3, v.remise());
                        ps.setTimestamp(4, Timestamp.valueOf(v.debut()));
                        ps.setTimestamp(5, v.fin() == null ? null : Timestamp.valueOf(v.fin()));
                        ps.setBoolean(6, v.active());
                        if (id != null) ps.setLong(7, id);
                        ps.executeUpdate();
                        if (id != null) return id;
                        try (var keys = ps.getGeneratedKeys()) {
                            if (!keys.next()) throw new java.sql.SQLException("Identifiant manquant");
                            return keys.getLong(1);
                        }
                    }
                });
                journal.enregistrer(auteur, id == null ? "CAISSE_PROMOTION_GLOBALE_CREEE" : "CAISSE_PROMOTION_GLOBALE_MODIFIEE",
                        v.code() + " | " + v.remise().toPlainString() + "% | " + (v.active() ? "active" : "inactive"));
                return lire(cible).stream().findFirst().orElseThrow(() -> new NotFoundException("Promotion introuvable"));
            });
        } catch (DataAccessException e) {
            if (e.getCause() instanceof java.sql.SQLException sql && ("23505".equals(sql.getSQLState()) || sql.getErrorCode() == 1062))
                throw new BusinessException("Ce code promotionnel existe déjà");
            throw e;
        }
    }

    public void supprimer(long id, long auteur) {
        db.runInTransaction(() -> {
            db.withConnection(c -> {
                try (var p = c.prepareStatement("UPDATE promotion p SET active=FALSE,supprimee=TRUE WHERE p.id=? AND "+GLOBAL)) {
                    p.setLong(1, id);
                    p.setString(2, PromotionProduitDao.CODE_PREFIX+"%");
                    if (p.executeUpdate() != 1) throw new NotFoundException("Promotion globale introuvable");
                    return null;
                }
            });
            journal.enregistrer(auteur, "CAISSE_PROMOTION_SUPPRIMEE", "Promotion #"+id);
        });
    }

    private static Valeurs valider(Demande d) {
        if (d == null || d.code() == null || d.libelle() == null || d.pourcentageRemise() == null || d.active() == null)
            throw new ValidationException("Code, libellé, remise et activation obligatoires");
        String code = d.code().strip();
        if (!code.matches("[A-Za-z0-9_-]{1,30}") || code.toUpperCase(Locale.ROOT).startsWith(PromotionProduitDao.CODE_PREFIX))
            throw new ValidationException("Code invalide ou réservé aux promotions produit");
        String libelle = d.libelle().strip();
        if (libelle.isEmpty() || libelle.length() > 120)
            throw new ValidationException("Libellé : 1 à 120 caractères");
        BigDecimal remise = d.pourcentageRemise();
        if (remise.signum() <= 0 || remise.compareTo(BigDecimal.valueOf(100)) > 0 || remise.stripTrailingZeros().scale() > 2)
            throw new ValidationException("Remise : entre 0,01 et 100 %, deux décimales maximum");
        try {
            if (d.debut() == null || d.debut().isBlank()) throw new ValidationException("Date de début obligatoire");
            var debut = LocalDateTime.parse(d.debut());
            var fin = d.fin() == null || d.fin().isBlank() ? null : LocalDateTime.parse(d.fin());
            if (fin != null && fin.isBefore(debut)) throw new ValidationException("La fin doit être postérieure ou égale au début");
            if (debut.getYear() < 1000 || debut.getYear() > 9999 || (fin != null && (fin.getYear() < 1000 || fin.getYear() > 9999)))
                throw new ValidationException("Date hors limites");
            return new Valeurs(code, libelle, remise, debut, fin, d.active());
        } catch (DateTimeParseException e) {
            throw new ValidationException("Date ou heure invalide");
        }
    }
}
