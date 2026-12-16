package com.restaurant.demo;

import com.restaurant.core.*;
import com.restaurant.core.Module;

/** Module de validation du socle, à supprimer ensuite. */
public class DemoModule implements Module {
    record Ping() implements DomainEvent {}

    @Override public void createServices(AppContext ctx) {}

    @Override public void registerRoutes(AppContext ctx) {
        ctx.eventBus().subscribe(Ping.class, e -> System.out.println("Événement reçu"));
        ctx.router().get("/api/sante", Role.PUBLIC, c -> {
            int un = ctx.database().inTransaction(() -> {
                int v = ctx.database().withConnection(con -> {
                    try (var st = con.createStatement(); var rs = st.executeQuery("SELECT 1")) {
                        rs.next();
                        return rs.getInt(1);
                    }
                });
                ctx.eventBus().publish(new Ping());
                return v;
            });
            c.json(java.util.Map.of("base", un == 1));
        });
        ctx.router().get("/api/demo/moi", Role.TOUS, c -> c.json(c.currentUser()));
    }
}
