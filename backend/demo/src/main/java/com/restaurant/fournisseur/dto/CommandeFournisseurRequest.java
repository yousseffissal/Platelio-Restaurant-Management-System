package com.restaurant.fournisseur.dto;

import com.restaurant.core.exception.ValidationException;
import java.time.LocalDate;
import java.util.List;

public record CommandeFournisseurRequest(long fournisseurId, LocalDate dateLivraisonPrevue, List<LigneRequest> lignes) {
    public void validate() {
        if (fournisseurId <= 0 || lignes == null || lignes.isEmpty()) throw new ValidationException("Fournisseur et au moins une ligne obligatoires");
        for (LigneRequest l : lignes)
            if (l.quantite() == null || l.quantite().signum() <= 0 || l.prixUnitaire() == null || l.prixUnitaire().signum() < 0)
                throw new ValidationException("Chaque ligne exige une quantité positive et un prix");
    }
}
