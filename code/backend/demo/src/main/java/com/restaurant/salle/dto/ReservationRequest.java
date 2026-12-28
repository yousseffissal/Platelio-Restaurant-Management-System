package com.restaurant.salle.dto;

import com.restaurant.client.dto.ClientRequest;
import com.restaurant.core.exception.ValidationException;
import java.time.LocalDateTime;

public record ReservationRequest(
        Long clientId,
        ClientRequest nouveauClient,
        Long tableId,
        LocalDateTime dateHeure,
        int nombrePersonnes,
        String notes
) {
    /** Constructeur de compatibilité pour les appels existants avec un client déjà enregistré. */
    public ReservationRequest(Long clientId, Long tableId, LocalDateTime dateHeure, int nombrePersonnes, String notes) {
        this(clientId, null, tableId, dateHeure, nombrePersonnes, notes);
    }

    public void validate() {
        boolean aClientId = clientId != null;
        boolean aNouveauClient = nouveauClient != null;
        if (aClientId == aNouveauClient) {
            throw new ValidationException("Indiquez soit un client existant, soit les informations d'un nouveau client");
        }
        if (aClientId && clientId <= 0) {
            throw new ValidationException("Identifiant client invalide");
        }
        if (aNouveauClient) {
            nouveauClient.validate();
        }
        if (dateHeure == null || nombrePersonnes <= 0 || nombrePersonnes > 50) {
            throw new ValidationException("Date et nombre de personnes valides obligatoires");
        }
    }
}
