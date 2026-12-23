package com.restaurant.salle.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.salle.dto.StatutTableRequest;
import com.restaurant.salle.dto.TableDto;
import com.restaurant.salle.dto.TableRequest;
import com.restaurant.salle.service.TableService;
import java.util.Set;

public class TableHandler {
    public TableHandler(Router r, TableService service) {
        Set<Role> lecture = Set.of(Role.SERVEUR, Role.CAISSIER, Role.CUISINIER, Role.RESPONSABLE);
        Set<Role> gestion = Set.of(Role.SERVEUR, Role.RESPONSABLE);
        //Renvoie toutes les tables,
        r.get("/api/tables", lecture, c -> c.json(service.lister().stream().map(TableDto::from).toList()));
        //Crée une nouvelle table
        r.post("/api/tables", gestion, c -> {
            TableRequest q = c.body(TableRequest.class);
            q.validate();
            c.status(201).json(TableDto.from(service.creer(q)));
        });
        //Cherche les tables libres
        r.get("/api/tables/disponibles", lecture, c -> c.json(service.disponibles(
                Params.dateTime(c, "debut"), Params.dateTime(c, "fin"), Params.entier(c, "personnes", 1))
                .stream().map(TableDto::from).toList()));
        //Change le statut d'une table
        r.patch("/api/tables/{id}/statut", gestion, c -> {
            StatutTableRequest q = c.body(StatutTableRequest.class);
            q.validate();
            c.json(TableDto.from(service.changerStatut(c.pathLong("id"), q.statut())));
        });
    }
}
