package com.restaurant.salle.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.salle.dto.StatutTableRequest;
import com.restaurant.salle.dto.TableDto;
import com.restaurant.salle.dto.TableRequest;
import com.restaurant.salle.service.TableService;
import java.util.Set;

/** Expose les routes de consultation, de configuration et de libération des tables. */
public class TableHandler {
    public TableHandler(Router r, TableService service) {
        Set<Role> lecture = Set.of(Role.SERVEUR, Role.CAISSIER, Role.CUISINIER, Role.RESPONSABLE);
        Set<Role> gestion = Set.of(Role.SERVEUR, Role.RESPONSABLE);
        record Depart(Long visiteId) {}
        r.patch("/api/tables/{id}/depart", gestion, c -> {
            var q = c.body(Depart.class);
            if (q.visiteId() == null || q.visiteId() <= 0) throw new com.restaurant.core.exception.ValidationException("Visite obligatoire");
            c.json(TableDto.from(service.liberer(c.pathLong("id"), q.visiteId(), c.currentUser().id())));
        });
        record TypeRequest(com.restaurant.salle.model.TypeUtilisationTable typeUtilisation) {}
        r.patch("/api/tables/{id}/type-utilisation", Role.RESPONSABLE, c -> c.json(TableDto.from(service.changerType(c.pathLong("id"),
                c.body(TypeRequest.class).typeUtilisation()))));
        record Tarif(java.math.BigDecimal prix) {}
        r.get("/api/salle/tarif", Set.of(Role.RESPONSABLE, Role.SERVEUR, Role.CAISSIER), c -> c.json(new Tarif(service.tarif())));
        r.put("/api/salle/tarif", Role.RESPONSABLE, c -> {
            service.tarif(c.body(Tarif.class).prix());
            c.json(new Tarif(service.tarif()));
        });
        r.patch("/api/tables/{id}/supplement", Role.RESPONSABLE, c -> {
            service.supplement(c.pathLong("id"), c.body(Tarif.class).prix());
            c.json(TableDto.from(service.getById(c.pathLong("id"))));
        });
        r.get("/api/tables/reservables", Set.of(Role.RESPONSABLE, Role.CAISSIER), c -> c.noStore().json(service.catalogue(Params.entier(c,
                "personnes", 1)).stream().map(t -> TableDto.from(t.avecStatut(com.restaurant.salle.model.StatutTable.LIBRE)))
                .toList()));
        r.get("/api/tables/{id}/creneaux", Set.of(Role.RESPONSABLE, Role.CAISSIER), c -> {
            var date = Params.dateOuNull(c, "date");
            if (date == null) throw new com.restaurant.core.exception.ValidationException("Date obligatoire");
            c.noStore().json(service.creneaux(c.pathLong("id"), date, Params.entier(c, "personnes", 1)));
        });
        r.get("/api/tables", lecture, c -> c.noStore().json(service.listerDto(c.currentUser().role() != Role.CUISINIER)));
        r.post("/api/tables", Role.RESPONSABLE, c -> {
            TableRequest q = c.body(TableRequest.class);
            q.validate();
            c.status(201).json(TableDto.from(service.creer(q)));
        });
        r.get("/api/tables/disponibles", Set.of(Role.SERVEUR, Role.CAISSIER, Role.CUISINIER, Role.RESPONSABLE),
                c -> c.json(service.disponibles(
                Params.dateTime(c, "debut"), Params.dateTime(c, "fin"), Params.entier(c, "personnes", 1))
                .stream().map(TableDto::from).toList()));
        r.patch("/api/tables/{id}/statut", Role.RESPONSABLE, c -> {
            StatutTableRequest q = c.body(StatutTableRequest.class);
            q.validate();
            c.json(TableDto.from(service.changerStatut(c.pathLong("id"), q.statut())));
        });
    }
}
