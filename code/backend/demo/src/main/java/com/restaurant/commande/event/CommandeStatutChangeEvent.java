package com.restaurant.commande.event;

import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.commande.model.StatutCommande;
import com.restaurant.core.DomainEvent;

public record CommandeStatutChangeEvent(
        long commandeId,
        String numeroUnique,
        ModeConsommation modeConsommation,
        StatutCommande ancienStatut,
        StatutCommande nouveauStatut,
        Long clientId,
        Long employeId
) implements DomainEvent {}
