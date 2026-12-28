package com.restaurant.fournisseur.dto;

import com.restaurant.core.exception.ValidationException;
import com.restaurant.fournisseur.model.InvitationFournisseur.Decision;

public record ReponseFournisseurRequest(String token, Decision decision) {
    public void validateDecision() {
        if (decision != Decision.ACCEPTEE && decision != Decision.REFUSEE)
            throw new ValidationException("Choisissez accepter ou refuser.");
    }
}
