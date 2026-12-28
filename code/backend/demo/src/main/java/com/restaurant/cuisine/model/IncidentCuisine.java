package com.restaurant.cuisine.model;

import java.time.LocalDateTime;

public record IncidentCuisine(
        long id,
        long commandeId,
        long employeId,
        LocalDateTime dateSignalement,
        TypeIncident type,
        String description,
        boolean resolu
) {}
