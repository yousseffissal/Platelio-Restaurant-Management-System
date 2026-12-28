package com.restaurant.events;

import com.restaurant.core.DomainEvent;

public record CommandeConfirmeeEvent(long commandeId) implements DomainEvent {}
