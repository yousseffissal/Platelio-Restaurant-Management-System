package com.restaurant.events;

import com.restaurant.core.DomainEvent;

/** Première ligne d'une commande démarrée : le module commande la passe EN_PREPARATION. */
public record PreparationDemarreeEvent(long commandeId, long employeId) implements DomainEvent {}
