package com.restaurant.core;

import java.util.*;
import java.util.concurrent.*;
import java.util.function.Consumer;

/** Diffuse les événements métier aux abonnés des différents modules. */
public class EventBus {
    private final Map<Class< ? >, List<Consumer<DomainEvent>>> subscribers = new ConcurrentHashMap<>();

    /** Abonné critique (stock, facture) : son erreur remonte et annule la transaction. */
    public <E extends DomainEvent> void subscribe(Class<E> type, Consumer<E> consumer) {
        subscribers.computeIfAbsent(type, k -> new CopyOnWriteArrayList<>())
                .add(e -> consumer.accept(type.cast(e)));
    }

    /** Abonné secondaire (notification) : son erreur est journalisée et ignorée. */
    public <E extends DomainEvent> void subscribeSafe(Class<E> type, Consumer<E> consumer) {
        subscribe(type, e -> {
            try {
                consumer.accept(e);
            }
            catch (RuntimeException ex) {
                System.err.println("Abonné en échec : " + ex);
            }
        });
    }

    public void publish(DomainEvent event) {
        subscribers.getOrDefault(event.getClass(), List.of()).forEach(c -> c.accept(event));
    }
}
