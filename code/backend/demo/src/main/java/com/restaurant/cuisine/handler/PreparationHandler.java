package com.restaurant.cuisine.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.cuisine.dto.LigneCuisineDto;
import com.restaurant.cuisine.service.PreparationService;
import java.util.Set;

/** Expose les actions sur les lignes de préparation. */
public class PreparationHandler {
    public PreparationHandler(Router r, PreparationService service) {
        r.get("/api/cuisine/file", Set.of(Role.CUISINIER, Role.RESPONSABLE),
                c -> c.json(service.file(c.queryParam("poste")).stream().map(LigneCuisineDto::from).toList()));
        r.patch("/api/cuisine/lignes/{id}/demarrer", Role.CUISINIER,
                c -> c.json(LigneCuisineDto.from(service.demarrer(c.pathLong("id"), c.currentUser().id()))));
        r.patch("/api/cuisine/lignes/{id}/terminer", Role.CUISINIER,
                c -> c.json(LigneCuisineDto.from(service.terminer(c.pathLong("id"), c.currentUser().id()))));
    }
}
