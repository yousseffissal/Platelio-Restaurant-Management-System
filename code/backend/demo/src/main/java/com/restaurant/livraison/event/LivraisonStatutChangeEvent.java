package com.restaurant.livraison.event;

import com.restaurant.core.DomainEvent;
import com.restaurant.livraison.model.StatutLivraison;

public record LivraisonStatutChangeEvent(
        long livraisonId,
        long commandeId,
        Long employeId,
        StatutLivraison ancienStatut,
        StatutLivraison nouveauStatut,
        String motifEchec
) implements DomainEvent {}
