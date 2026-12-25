package com.restaurant.events;

import com.restaurant.core.DomainEvent;

/** Toutes les lignes sont prêtes : le module commande la passe PRETE. */
public record CommandePreteEvent(long commandeId, long employeId) implements DomainEvent {}
