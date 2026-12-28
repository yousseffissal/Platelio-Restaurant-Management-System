package com.restaurant.reporting.service;

import com.restaurant.core.exception.ValidationException;
import com.restaurant.reporting.dao.ReportingDao;
import com.restaurant.reporting.dto.MargeDto;
import com.restaurant.reporting.dto.PerformanceEmployeDto;
import com.restaurant.reporting.dto.PointDto;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Consolide les données de gestion pour les indicateurs et les rapports. */
public class ServiceReporting {
    private final ReportingDao dao;

    public ServiceReporting(ReportingDao dao) {
        this.dao = dao;
    }

    private static LocalDateTime debut(LocalDate d, LocalDate f) {
        if (d == null || f == null || d.isAfter(f)) throw new ValidationException("Période invalide");
        return d.atStartOfDay();
    }

    private static LocalDateTime fin(LocalDate f) {
        return f.plusDays(1).atStartOfDay();
    }

    public List<PointDto> ventesParProduit(LocalDate d, LocalDate f) {
        return dao.ventesParProduit(debut(d, f), fin(f));
    }

    public List<PointDto> ventesParCategorie(LocalDate d, LocalDate f) {
        return dao.ventesParCategorie(debut(d, f), fin(f));
    }

    public List<PointDto> commandesParMode(LocalDate d, LocalDate f) {
        return dao.commandesParMode(debut(d, f), fin(f));
    }

    public List<PointDto> paiementsParMode(LocalDate d, LocalDate f) {
        return dao.paiementsParMode(debut(d, f), fin(f));
    }

    public List<PointDto> topProduits(LocalDate d, LocalDate f, int limite) {
        return dao.topProduits(debut(d, f), fin(f), limite);
    }

    public List<PointDto> flopProduits(LocalDate d, LocalDate f, int limite) {
        return dao.flopProduits(debut(d, f), fin(f), limite);
    }

    public List<PointDto> activiteParHeure(LocalDate d, LocalDate f) {
        return dao.activiteParHeure(debut(d, f), fin(f));
    }

    public List<PointDto> consommationIngredients(LocalDate d, LocalDate f, int limite) {
        return dao.consommationIngredients(debut(d, f), fin(f), limite);
    }

    public List<PerformanceEmployeDto> performancesEmployes(LocalDate d, LocalDate f) {
        return dao.performancesEmployes(debut(d, f), fin(f));
    }

    public List<PointDto> delaiPreparation(LocalDate d, LocalDate f) {
        return dao.delaiPreparation(debut(d, f), fin(f));
    }

    public List<PointDto> delaiLivraison(LocalDate d, LocalDate f) {
        return dao.delaiLivraison(debut(d, f), fin(f));
    }

    public List<PointDto> depensesApprovisionnement(LocalDate d, LocalDate f) {
        return dao.depensesApprovisionnement(debut(d, f), fin(f));
    }

    public List<MargeDto> marges(LocalDate d, LocalDate f) {
        return dao.marges(debut(d, f), fin(f));
    }

    public List<PointDto> tauxAnnulation(LocalDate d, LocalDate f) {
        long[] n = dao.compterCommandes(debut(d, f), fin(f));
        double taux = n[1] == 0 ? 0 : n[0] * 100.0 / n[1];
        return List.of(new PointDto("Annulées", n[0]), new PointDto("Total", n[1]), new PointDto("Taux d'annulation (%)",
                Math.round(taux * 10) / 10.0));
    }
}
