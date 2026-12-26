package com.restaurant.facturation.service;

import com.restaurant.core.Database;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.facturation.dao.FactureDao;
import com.restaurant.facturation.dao.PaiementDao;
import com.restaurant.facturation.dto.FactureDetailDto;
import com.restaurant.facturation.dto.PaiementRequest;
import com.restaurant.facturation.dto.RemboursementRequest;
import com.restaurant.facturation.model.Facture;
import com.restaurant.facturation.model.Paiement;
import com.restaurant.facturation.model.StatutFacture;
import com.restaurant.facturation.model.StatutPaiement;
import com.restaurant.personnel.service.JournalService;
import java.math.BigDecimal;

public class PaiementService {
    private final FactureDao factures;
    private final PaiementDao paiements;
    private final Database db;
    private final JournalService journal;

    public PaiementService(FactureDao factures, PaiementDao paiements, Database db, JournalService journal) {
        this.factures = factures;
        this.paiements = paiements;
        this.db = db;
        this.journal = journal;
    }

    public FactureDetailDto encaisser(long factureId, PaiementRequest r, long caissierId) {
        return db.inTransaction(() -> {
            Facture f = factures.lockById(factureId)
                    .orElseThrow(() -> new NotFoundException("Facture introuvable"));

            if (f.statut() == StatutFacture.ANNULEE || f.statut() == StatutFacture.REMBOURSEE) {
                throw new BusinessException("Impossible d'encaisser une facture " + f.statut());
            }
            if (f.estSoldee() || f.statut() == StatutFacture.PAYEE) {
                throw new BusinessException("Facture déjà intégralement payée");
            }
            BigDecimal reste = f.getResteAPayer();
            if (r.montant().compareTo(reste) > 0) {
                throw new BusinessException("Montant supérieur au reste à payer (" + reste + ")");
            }

            long paiementId = paiements.creer(factureId, caissierId, r);

            BigDecimal nouveauPaye = f.montantPaye().add(r.montant());
            StatutFacture nouveauStatut = nouveauPaye.compareTo(f.montantNetAPayer()) >= 0
                    ? StatutFacture.PAYEE
                    : StatutFacture.PARTIELLEMENT_PAYEE;

            factures.majPaiement(factureId, nouveauPaye, nouveauStatut);
            journal.enregistrer(
                    caissierId,
                    "PAIEMENT_ENCAISSE",
                    "Facture " + factureId + " | Paiement " + paiementId + " | " + r.montant() + " (" + r.modePaiement() + ")"
            );
            return FactureDetailDto.of(factures.findById(factureId).orElseThrow(), paiements.findByFactureId(factureId));
        });
    }

    public FactureDetailDto rembourser(long paiementId, RemboursementRequest r, long responsableId) {
        return db.inTransaction(() -> {
            Paiement p = paiements.lockById(paiementId)
                    .orElseThrow(() -> new NotFoundException("Paiement introuvable"));

            if (p.statut() == StatutPaiement.ECHOUE || p.statut() == StatutPaiement.REMBOURSE) {
                throw new BusinessException("Ce paiement ne peut plus être remboursé");
            }
            BigDecimal remboursable = p.montant().subtract(p.montantRembourse());
            if (r.montant().compareTo(remboursable) > 0) {
                throw new BusinessException("Montant remboursable maximum : " + remboursable);
            }

            Facture f = factures.lockById(p.factureId())
                    .orElseThrow(() -> new NotFoundException("Facture introuvable"));

            BigDecimal totalRembourse = p.montantRembourse().add(r.montant());
            StatutPaiement statutPaiement = totalRembourse.compareTo(p.montant()) >= 0
                    ? StatutPaiement.REMBOURSE
                    : StatutPaiement.PARTIELLEMENT_REMBOURSE;

            paiements.enregistrerRemboursement(paiementId, totalRembourse, statutPaiement, r.motif());

            BigDecimal nouveauPaye = f.montantPaye().subtract(r.montant()).max(BigDecimal.ZERO);
            StatutFacture statutFacture = nouveauPaye.compareTo(BigDecimal.ZERO) == 0
                    ? StatutFacture.REMBOURSEE
                    : StatutFacture.PARTIELLEMENT_PAYEE;

            factures.majPaiement(f.id(), nouveauPaye, statutFacture);
            journal.enregistrer(
                    responsableId,
                    "PAIEMENT_REMBOURSE",
                    "Paiement " + paiementId + " | -" + r.montant() + " | Motif : " + r.motif()
            );
            return FactureDetailDto.of(factures.findById(f.id()).orElseThrow(), paiements.findByFactureId(f.id()));
        });
    }
}
