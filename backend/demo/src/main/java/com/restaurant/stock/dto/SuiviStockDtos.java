package com.restaurant.stock.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class SuiviStockDtos {
    private SuiviStockDtos() {}
    public record Lot(long id, long ingredientId, String ingredient, String unite, String numeroLot,
                      BigDecimal quantiteRestante, LocalDate dateReception, LocalDate datePeremption,
                      BigDecimal prixUnitaireAchat, String etat) {}
    public record Controle(LocalDate date, LocalDateTime confirmeLe, long employeId, String responsable, String observation) {}
    public record EtatControle(LocalDate date, Controle controle, long lotsPerimes, long lotsProches) {}
    public record ConfirmationControle(Boolean fefoConfirme, String observation) {}
    public record Retrait(BigDecimal quantiteAttendue) {}
    public record Prelevement(long id, long ingredientId, String ingredient, String unite, long lotId,
                             String numeroLot, BigDecimal quantite, LocalDate datePeremption) {}
    public record Perte(long id, long ingredientId, String ingredient, String unite, Long lotId, String numeroLot,
                        String categorie, BigDecimal quantite, BigDecimal prixUnitaire, BigDecimal montant,
                        String motif, LocalDateTime date, String responsable) {}
    public record Charge(long id, String reference, LocalDate date, String categorie, String libelle,
                         BigDecimal montant, String responsable, LocalDateTime annuleLe, String annulePar,
                         String motifAnnulation) {}
    public record NouvelleCharge(String reference, LocalDate date, String categorie, String libelle, BigDecimal montant) {}
    public record AnnulationCharge(String motif) {}
    public record PrixLot(BigDecimal prixUnitaire, String justificatif) {}
    public record ManqueValorisation(Long lotId, String numeroLot, long ingredientId, String ingredient,
                                      String unite, long mouvements, BigDecimal quantite) {}
    public record Bilan(LocalDate debut, LocalDate fin, BigDecimal recettes, BigDecimal consommation,
                        BigDecimal pertes, BigDecimal charges, long mouvementsNonValorises,
                        BigDecimal resultatConnu, BigDecimal resultat, List<Mois> mois, List<ManqueValorisation> prixManquants) {}
    public record Mois(String mois, BigDecimal recettes, BigDecimal consommation, BigDecimal pertes,
                       BigDecimal charges, long mouvementsNonValorises, BigDecimal resultatConnu, BigDecimal resultat) {}
}
