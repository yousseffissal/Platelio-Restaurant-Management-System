package com.restaurant.personnel.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.personnel.dto.EmployeDto;
import com.restaurant.personnel.dto.EmployeRequest;
import com.restaurant.personnel.model.RoleEmploye;
import com.restaurant.personnel.service.EmployeService;
import com.restaurant.personnel.service.JournalService;
import java.time.LocalDate;
import java.util.Map;

public class EmployeHandler {
    record Activation(Boolean actif) {}
    public EmployeHandler(Router r, EmployeService service, JournalService journal) {
        Role resp = Role.RESPONSABLE;
        //envoi la list de tous les employe
        r.get("/api/employes", resp, c -> {
            RoleEmploye role = null;
            String v = c.queryParam("role");
            try { if (v != null) role = RoleEmploye.valueOf(v); }
            catch (IllegalArgumentException e) { throw new ValidationException("Rôle inconnu"); }

            Long p = Params.nombre(c, "page"), t = Params.nombre(c, "taille");
            int page = p == null ? 1 : (int) Math.max(1, Math.min(p, 100000));
            int taille = t == null ? 20 : (int) Math.max(1, Math.min(t, 100));
            c.json(service.lister(role, page, taille));
        });
        //ajouter employe
        r.post("/api/employes", resp, c -> {
            EmployeRequest req = c.body(EmployeRequest.class);
            req.validate(true);
            c.status(201).json(EmployeDto.from(service.creer(req, c.currentUser().id())));
        });
        //recupperer un utilisateur par id
        r.get("/api/employes/{id}", resp, c -> c.json(EmployeDto.from(service.getById(c.pathLong("id")))));
        //modifier
        r.put("/api/employes/{id}", resp, c -> {
            EmployeRequest req = c.body(EmployeRequest.class);
            req.validate(false);
            c.json(EmployeDto.from(service.modifier(c.pathLong("id"), req, c.currentUser().id())));
        });
        
        r.patch("/api/employes/{id}/activation", resp, c -> {
            Activation a = c.body(Activation.class);
            if (a.actif() == null) throw new ValidationException("Champ actif obligatoire");
            c.json(EmployeDto.from(service.activer(c.pathLong("id"), a.actif(), c.currentUser().id())));
        });
        // Commandes et livraisons seront ajoutées quand ces modules existeront
        r.get("/api/employes/{id}/activite", resp, c -> {
            long id = service.getById(c.pathLong("id")).id();
            c.json(Map.of("dernieresOperations", journal.chercher(id, LocalDate.now().minusDays(30), LocalDate.now())));
        });
    }
}
