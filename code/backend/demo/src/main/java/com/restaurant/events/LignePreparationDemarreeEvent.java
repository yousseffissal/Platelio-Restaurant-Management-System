package com.restaurant.events;

import com.restaurant.core.DomainEvent;
public record LignePreparationDemarreeEvent(long ligneId, long commandeId, long employeId) implements DomainEvent {}
