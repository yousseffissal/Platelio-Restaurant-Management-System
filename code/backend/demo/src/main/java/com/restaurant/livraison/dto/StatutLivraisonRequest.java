package com.restaurant.livraison.dto;

import com.restaurant.core.exception.ValidationException;
import com.restaurant.livraison.model.StatutLivraison;

public record StatutLivraisonRequest(
        StatutLivraison statut,
        String motifEchec
) {
    public void validate() {
        if (statut == null) {
            throw new ValidationException("Statut obligatoire");
        }
        if (statut == StatutLivraison.ECHOUEE && (motifEchec == null || motifEchec.isBlank())) {
            throw new ValidationException("Motif d'échec obligatoire");
        }
        if (motifEchec != null && motifEchec.length() > 255) {
            throw new ValidationException("Motif : 255 caractères maximum");
        }
    }
}
