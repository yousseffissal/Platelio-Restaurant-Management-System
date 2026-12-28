package com.restaurant.core;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.ConcurrentHashMap;

public class NumeroGenerator {
    private final ConcurrentHashMap<String, AtomicInteger> counters = new ConcurrentHashMap<>();

    /** Ex. CMD-20261211-0042. Compteur en mémoire : repart à 1 au redémarrage. */
    public String next(String prefix) {
        String base = prefix + "-" + LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE);
        int n = counters.computeIfAbsent(base, k -> new AtomicInteger()).incrementAndGet();
        return base + "-" + String.format("%04d", n);
    }
}
