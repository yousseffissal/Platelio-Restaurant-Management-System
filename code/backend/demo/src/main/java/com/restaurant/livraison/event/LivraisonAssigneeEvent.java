package com.restaurant.livraison.event;

import com.restaurant.core.DomainEvent;

public record LivraisonAssigneeEvent(
        long livraisonId,
        long commandeId,
        long employeId
) implements DomainEvent {}
