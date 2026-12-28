package com.restaurant.livraison.model;

import java.time.LocalDateTime;

public record Livraison(
        long id,
        long commandeId,
        Long employeId,
        String adresseLivraison,
        String telephoneContact,
        String instructionsClient,
        StatutLivraison statut,
        LocalDateTime heureRecuperation,
        LocalDateTime heureDepart,
        LocalDateTime heureRemise,
        String motifEchec
) {}
