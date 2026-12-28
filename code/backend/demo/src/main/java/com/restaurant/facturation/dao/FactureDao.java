package com.restaurant.facturation.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.facturation.model.Facture;
import com.restaurant.facturation.model.StatutFacture;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public class FactureDao extends GenericDao<Facture, Long> {
    private static final String FILTRE =
            " WHERE (? IS NULL OR statut = ?) AND (? IS NULL OR date_emission >= ?) AND (? IS NULL OR date_emission < ?)";

    public FactureDao(Database db) {
        super(db, "facture", rs -> new Facture(
                rs.getLong("id"),
                rs.getLong("commande_id"),
                rs.getObject("promotion_id", Long.class),
                rs.getString("numero_facture"),
                rs.getObject("date_emission", LocalDateTime.class),
                rs.getBigDecimal("sous_total"),
                rs.getBigDecimal("montant_remises"),
                rs.getBigDecimal("frais_livraison"),
                rs.getBigDecimal("montant_net_a_payer"),
                rs.getBigDecimal("montant_paye"),
                StatutFacture.valueOf(rs.getString("statut")), rs.getBigDecimal("frais_reservation")
        ));
    }

    public Optional<Facture> lockById(long id) {
        return queryOne("SELECT * FROM facture WHERE id = ? FOR UPDATE", id);
    }

    public Optional<Facture> findByCommandeId(long commandeId) {
        return queryOne("SELECT * FROM facture WHERE commande_id = ?", commandeId);
    }

    public Optional<Facture> lockByCommandeId(long commandeId) {
        return queryOne("SELECT * FROM facture WHERE commande_id = ? FOR UPDATE", commandeId);
    }

    public List<Facture> lister(StatutFacture statut, LocalDate debut, LocalDate fin, int limite, int decalage) {
        String s = statut == null ? null : statut.name();
        LocalDateTime d = debut == null ? null : debut.atStartOfDay();
        LocalDateTime f = fin == null ? null : fin.plusDays(1).atStartOfDay();
        return query(
                "SELECT * FROM facture" + FILTRE + " ORDER BY date_emission DESC, id DESC LIMIT ? OFFSET ?",
                s, s, d, d, f, f, limite, decalage
        );
    }

    public long compter(StatutFacture statut, LocalDate debut, LocalDate fin) {
        String s = statut == null ? null : statut.name();
        LocalDateTime d = debut == null ? null : debut.atStartOfDay();
        LocalDateTime f = fin == null ? null : fin.plusDays(1).atStartOfDay();
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement("SELECT COUNT(*) FROM facture" + FILTRE)) {
                ps.setString(1, s);
                ps.setString(2, s);
                ps.setObject(3, d);
                ps.setObject(4, d);
                ps.setObject(5, f);
                ps.setObject(6, f);
                try (var rs = ps.executeQuery()) {
                    rs.next();
                    return rs.getLong(1);
                }
            }
        });
    }

    public long creer(long commandeId, Long promotionId, String numeroFacture,
            BigDecimal sousTotal, BigDecimal montantRemises, BigDecimal fraisLivraison,
            BigDecimal montantNetAPayer) {
        return insert(
                """
                INSERT INTO facture (
                    commande_id, promotion_id, numero_facture, date_emission,
                    sous_total, montant_remises, frais_livraison,
                    montant_net_a_payer, montant_paye, statut
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0.00, ?)
                """,
                commandeId, promotionId, numeroFacture, LocalDateTime.now(),
                sousTotal, montantRemises, fraisLivraison,
                montantNetAPayer, StatutFacture.EMISE.name()
        );
    }

    public void fraisReservation(long id, BigDecimal frais) {
        update("UPDATE facture SET frais_reservation=? WHERE id=?", frais, id);
    }

    public Optional<Facture> findByNumero(String numero) {
        return queryOne("SELECT * FROM facture WHERE numero_facture=?", numero);
    }

    public void appliquerPromotion(long factureId, Long promotionId, BigDecimal montantRemises, BigDecimal netAPayer) {
        update(
                "UPDATE facture SET promotion_id = ?, montant_remises = ?, montant_net_a_payer = ? WHERE id = ?",
                promotionId, montantRemises, netAPayer, factureId
        );
    }

    public void majPaiement(long id, BigDecimal montantPaye, StatutFacture statut) {
        update(
                "UPDATE facture SET montant_paye = ?, statut = ? WHERE id = ?",
                montantPaye, statut.name(), id
        );
    }

    public void changerStatut(long id, StatutFacture statut) {
        update("UPDATE facture SET statut = ? WHERE id = ?", statut.name(), id);
    }
}
