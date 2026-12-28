package com.restaurant.commande.model;

import java.time.LocalDateTime;

public record HistoriqueCommande(
        long id,
        long commandeId,
        Long employeId,
        LocalDateTime dateHeure,
        StatutCommande ancienStatut,
        StatutCommande nouveauStatut,
        String descriptionChangement
) {}
