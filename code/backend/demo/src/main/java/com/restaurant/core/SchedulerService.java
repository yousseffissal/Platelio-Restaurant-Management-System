package com.restaurant.core;

import java.util.concurrent.*;

/** Planifie les traitements périodiques du serveur. */
public class SchedulerService {
    private final ScheduledExecutorService executor = Executors.newSingleThreadScheduledExecutor();

    public void every(long period, TimeUnit unit, Runnable task) {
        executor.scheduleAtFixedRate(() -> {
            try {
                task.run();
            }
            catch (RuntimeException e) {
                e.printStackTrace();
            }
        }, 0, period, unit);
    }

    public void shutdown() {
        executor.shutdown();
    }
}
