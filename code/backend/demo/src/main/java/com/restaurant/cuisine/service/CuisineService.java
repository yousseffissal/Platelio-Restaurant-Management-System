package com.restaurant.cuisine.service;

import com.restaurant.core.PageResult;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.cuisine.dao.IncidentCuisineDao;
import com.restaurant.cuisine.dao.PosteCuisineDao;
import com.restaurant.cuisine.dto.IncidentCuisineRequest;
import com.restaurant.cuisine.dto.PosteCuisineRequest;
import com.restaurant.cuisine.model.IncidentCuisine;
import com.restaurant.cuisine.model.PosteCuisine;
import java.util.List;

/** Gère les postes et les incidents de préparation. */
public class CuisineService {
    private final PosteCuisineDao postes;
    private final IncidentCuisineDao incidents;

    public CuisineService(PosteCuisineDao postes, IncidentCuisineDao incidents) {
        this.postes = postes;
        this.incidents = incidents;
    }

    // --- Postes de cuisine ---

    public List<PosteCuisine> listerPostes() {
        return postes.lister();
    }

    public PosteCuisine getPoste(long id) {
        return postes.findById(id)
                .orElseThrow(() -> new NotFoundException("Poste de cuisine introuvable"));
    }

    public PosteCuisine creerPoste(PosteCuisineRequest r) {
        long id = postes.creer(r);
        return getPoste(id);
    }

    public PosteCuisine modifierPoste(long id, PosteCuisineRequest r) {
        getPoste(id);
        postes.modifier(id, r);
        return getPoste(id);
    }

    public void supprimerPoste(long id) {
        if (!postes.deleteById(id)) {
            throw new NotFoundException("Poste de cuisine introuvable");
        }
    }

    // --- Incidents cuisine ---

    public PageResult<IncidentCuisine> listerIncidents(Boolean resolu, int page, int taille) {
        var elements = incidents.lister(resolu, taille, (page - 1) * taille);
        return new PageResult<>(elements, page, taille, incidents.compter(resolu));
    }

    public IncidentCuisine getIncident(long id) {
        return incidents.findById(id)
                .orElseThrow(() -> new NotFoundException("Incident introuvable"));
    }

    public IncidentCuisine signalerIncident(IncidentCuisineRequest r, long employeId) {
        long id = incidents.creer(r, employeId);
        return getIncident(id);
    }

    public IncidentCuisine resoudreIncident(long id, boolean resolu) {
        getIncident(id);
        incidents.marquerResolu(id, resolu);
        return getIncident(id);
    }
}
