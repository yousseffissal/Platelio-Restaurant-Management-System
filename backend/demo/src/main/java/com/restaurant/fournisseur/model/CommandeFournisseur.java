package com.restaurant.fournisseur.model;

import com.restaurant.core.exception.BusinessException;
import java.math.BigDecimal;
import java.time.LocalDate;

public record CommandeFournisseur(long id, long fournisseurId, String reference, LocalDate dateCreation,
                                  LocalDate dateLivraisonPrevue, StatutCommandeFournisseur statut, BigDecimal montantTotal) {
    public CommandeFournisseur changerStatut(StatutCommandeFournisseur cible) {
        if (!statut.peutPasserA(cible)) throw new BusinessException("Transition interdite : " + statut + " vers " + cible);
        return new CommandeFournisseur(id, fournisseurId, reference, dateCreation, dateLivraisonPrevue, cible, montantTotal);
    }
}
