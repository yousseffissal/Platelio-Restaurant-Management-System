package com.restaurant.fournisseur.dto;

import com.restaurant.fournisseur.model.CommandeFournisseur;
import com.restaurant.fournisseur.model.LigneCommandeFournisseur;
import com.restaurant.fournisseur.model.StatutCommandeFournisseur;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record CommandeFournisseurDto(long id, long fournisseurId, String reference, LocalDate dateCreation,
        LocalDate dateLivraisonPrevue, StatutCommandeFournisseur statut, BigDecimal montantTotal,
        List<LigneDto> lignes, InvitationDto invitation) {
    public static CommandeFournisseurDto from(CommandeFournisseur c, List<LigneCommandeFournisseur> lignes,
            InvitationDto invitation) {
        return new CommandeFournisseurDto(c.id(), c.fournisseurId(), c.reference(), c.dateCreation(), c.dateLivraisonPrevue(),
                c.statut(), c.montantTotal(), lignes.stream().map(LigneDto::from).toList(), invitation);
    }
}
