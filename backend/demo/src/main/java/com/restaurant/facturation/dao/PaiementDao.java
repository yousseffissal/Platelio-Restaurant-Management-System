package com.restaurant.facturation.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.facturation.dto.PaiementRequest;
import com.restaurant.facturation.model.ModePaiement;
import com.restaurant.facturation.model.Paiement;
import com.restaurant.facturation.model.StatutPaiement;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public class PaiementDao extends GenericDao<Paiement, Long> {

    public PaiementDao(Database db) {
        super(db, "paiement", rs -> new Paiement(
                rs.getLong("id"),
                rs.getLong("facture_id"),
                rs.getObject("employe_id", Long.class),
                rs.getObject("client_id", Long.class),
                rs.getBigDecimal("montant"),
                rs.getObject("date_paiement", LocalDateTime.class),
                ModePaiement.valueOf(rs.getString("mode_paiement")),
                StatutPaiement.valueOf(rs.getString("statut")),
                rs.getString("reference_transaction"),
                rs.getBigDecimal("montant_rembourse"),
                rs.getObject("date_remboursement", LocalDateTime.class),
                rs.getString("motif_remboursement")
        ));
    }

    public Optional<Paiement> lockById(long id) {
        return queryOne("SELECT * FROM paiement WHERE id = ? FOR UPDATE", id);
    }

    public List<Paiement> findByFactureId(long factureId) {
        return query("SELECT * FROM paiement WHERE facture_id = ? ORDER BY date_paiement DESC, id DESC", factureId);
    }

    public long creer(long factureId, Long employeId, PaiementRequest r) {
        return insert(
                """
                INSERT INTO paiement (
                    facture_id, employe_id, client_id, montant,
                    date_paiement, mode_paiement, statut, reference_transaction, montant_rembourse
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0.00)
                """,
                factureId,
                employeId,
                r.clientId(),
                r.montant(),
                LocalDateTime.now(),
                r.modePaiement().name(),
                StatutPaiement.VALIDE.name(),
                r.referenceTransaction()
        );
    }

    public void enregistrerRemboursement(long id, BigDecimal nouveauMontantRembourse,
            StatutPaiement statut, String motif) {
        update(
                """
                UPDATE paiement
                SET montant_rembourse = ?,
                    statut = ?,
                    date_remboursement = ?,
                    motif_remboursement = ?
                WHERE id = ?
                """,
                nouveauMontantRembourse,
                statut.name(),
                LocalDateTime.now(),
                motif,
                id
        );
    }
}
