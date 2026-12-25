package com.restaurant.fournisseur.dto;

import com.restaurant.core.exception.ValidationException;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Quantités reçues lors de cette livraison (pas le cumul). */
public record ReceptionRequest(List<ReceptionLigne> lignes) {
    public void validate() {
        if (lignes == null || lignes.isEmpty()) throw new ValidationException("Aucune ligne reçue");
        Set<Long> vues = new HashSet<>();
        boolean quelqueChose = false;
        for (ReceptionLigne l : lignes) {
            if (l.quantiteRecue() == null || l.quantiteRecue().signum() < 0 || !vues.add(l.ligneId()))
                throw new ValidationException("Quantités invalides ou ligne en double");
            if (l.quantiteRecue().signum() > 0) {
                quelqueChose = true;
                if (l.numeroLot() == null || l.numeroLot().isBlank()) throw new ValidationException("Numéro de lot obligatoire");
            }
        }
        if (!quelqueChose) throw new ValidationException("Aucune quantité reçue");
    }
}
