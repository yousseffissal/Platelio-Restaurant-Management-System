package com.restaurant.commande.event;

import com.restaurant.commande.model.LigneCommande;
import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.core.DomainEvent;
import java.math.BigDecimal;
import java.util.List;

public record CommandeCreeeEvent(
        long commandeId,
        String numeroUnique,
        ModeConsommation modeConsommation,
        Long clientId,
        Long tableId,
        Long employeId,
        BigDecimal montantTotal,
        List<LigneCommande> lignes
) implements DomainEvent {
    public CommandeCreeeEvent {
        lignes = lignes == null ? List.of() : List.copyOf(lignes);
    }
}
