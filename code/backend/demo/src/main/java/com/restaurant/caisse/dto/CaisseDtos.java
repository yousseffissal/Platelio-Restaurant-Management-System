package com.restaurant.caisse.dto;

import com.restaurant.core.PageResult;
import com.restaurant.facturation.model.ModePaiement;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class CaisseDtos {
    private CaisseDtos() {}
    public record MontantRequest(BigDecimal montantRecu, ModePaiement modePaiement, String referenceTransaction) {}
    public record RemiseRequest(List<Long> commandeIds, BigDecimal montantRecu, ModePaiement modePaiement, String referenceTransaction) {}
    public record CommandeDue(long id, String numero, LocalDateTime dateCreation,
                              LocalDateTime heureRemise, String mode, BigDecimal montant) {}
    public record LivreurDue(long livreurId, String nom, long nombre, BigDecimal total) {}
    public record Remise(long livreurId, List<CommandeDue> commandes, BigDecimal total) {}
    public record Recu(long id, LocalDate jour, LocalDateTime dateEncaissement, long nombre, BigDecimal montant) {}
    public record Jour(LocalDate date, long nombre, BigDecimal total, BigDecimal surPlace,
                       BigDecimal aEmporter, BigDecimal livraison) {}
    public record CommandeEncaissee(long id, String numero, String mode, BigDecimal montant,
                                    long encaissementId, LocalDateTime dateEncaissement,
                                    long caissierId, String caissier, Long livreurId, String livreur, String type, String mouvementKey) {}
    public record DetailJour(Jour jour, PageResult<CommandeEncaissee> commandes) {}
}
