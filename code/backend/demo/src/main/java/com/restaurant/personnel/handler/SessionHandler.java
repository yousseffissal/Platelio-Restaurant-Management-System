package com.restaurant.personnel.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.personnel.service.EmployeService;
import com.restaurant.personnel.service.SessionService;

/** Administration des sessions d'un employé, réservée au responsable. */
public class SessionHandler {
    public SessionHandler(Router r, SessionService sessions, EmployeService employes) {
        r.get("/api/admin/sessions", Role.RESPONSABLE, c -> c.noStore().json(sessions.toutes(c.currentSessionJti())));
        r.get("/api/employes/{id}/sessions", Role.RESPONSABLE, c -> {
            long id = c.pathLong("id");
            employes.getById(id);
            c.json(sessions.lister(id, c.currentSessionJti()));
        });

        r.delete("/api/employes/{id}/sessions/{sessionId}", Role.RESPONSABLE, c -> {
            long id = c.pathLong("id");
            employes.getById(id);
            sessions.revoquer(c.pathLong("sessionId"), id, c.currentUser().id());
            c.noContent();
        });
    }
}
