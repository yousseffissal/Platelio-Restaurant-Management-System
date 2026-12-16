package com.restaurant.personnel.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.personnel.service.JournalService;
import java.time.LocalDate;

public class JournalHandler {
    public JournalHandler(Router r, JournalService service) {
        r.get("/api/journal", Role.RESPONSABLE, c -> {
            LocalDate fin = Params.date(c, "fin", LocalDate.now());
            c.json(service.chercher(Params.nombre(c, "employeId"), Params.date(c, "debut", fin.minusDays(30)), fin));
        });
    }
}
