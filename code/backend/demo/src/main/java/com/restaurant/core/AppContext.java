package com.restaurant.core;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Registre des services et des ressources partagés par les modules. */
public class AppContext {

    private final Map<Class< ? >, Object> services = new ConcurrentHashMap<>();

    private final Config config;
    private final Database database;
    private final EventBus eventBus = new EventBus();
    private final SchedulerService scheduler = new SchedulerService();
    private final JwtService jwtService;
    private final Router router;

    public AppContext(Config config) {

        this.config = config;

        this.jwtService = new JwtService(
                config.get("jwt.secret"),
                config.getInt("jwt.duree.minutes")
        );

        this.router = new Router(
                new AuthFilter(
                        jwtService,
                        id -> get(AuthUserResolver.class).resolve(id),
                        claims -> get(AuthSessionValidator.class).validate(claims),
                        () -> get(ClientAuthResolver.class)
                ),
                new CorsFilter(
                        config.get("cors.origin")
                )
        );

        this.database = new Database(config);
    }

    public <T> void register(Class<T> type, T service) {

        if (services.putIfAbsent(type, service) != null) {

            throw new IllegalStateException(
                    "Service déjà enregistré : "
                            + type.getSimpleName()
            );
        }
    }

    public <T> T get(Class<T> type) {

        Object s = services.get(type);

        if (s == null) {
            throw new IllegalStateException(
                    "Service non enregistré : " + type.getSimpleName()
            );
        }

        return type.cast(s);
    }

    public Config config() {
        return config;
    }

    public Database database() {
        return database;
    }

    public EventBus eventBus() {
        return eventBus;
    }

    public SchedulerService scheduler() {
        return scheduler;
    }

    public JwtService jwtService() {
        return jwtService;
    }

    public Router router() {
        return router;
    }
}
