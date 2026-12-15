package com.restaurant.personnel.dto;

import com.restaurant.core.exception.ValidationException;

public record LoginRequest(String identifiant, String motDePasse) {
    public void validate() {
        if (identifiant == null || motDePasse == null) throw new ValidationException("Identifiant et mot de passe obligatoires");
    }
}
