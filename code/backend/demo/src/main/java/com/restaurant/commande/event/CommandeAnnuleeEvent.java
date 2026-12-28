package com.restaurant.commande.event;

import com.restaurant.commande.model.LigneCommande;
import com.restaurant.commande.model.StatutCommande;
import com.restaurant.core.DomainEvent;
import java.util.List;

public record CommandeAnnuleeEvent(
        long commandeId,
        String numeroUnique,
        StatutCommande ancienStatut,
        Long employeId,
        String motif,
        List<LigneCommande> lignes
) implements DomainEvent {
    public CommandeAnnuleeEvent {
        lignes = lignes == null ? List.of() : List.copyOf(lignes);
    }
}
