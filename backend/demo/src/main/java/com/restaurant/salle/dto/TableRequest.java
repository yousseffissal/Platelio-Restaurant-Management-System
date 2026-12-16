package com.restaurant.salle.dto;

import com.restaurant.core.exception.ValidationException;

public record TableRequest(int numero, int capacite, String localisation) {
    public void validate() {
        if (numero <= 0 || capacite <= 0) throw new ValidationException("Numéro et capacité doivent être positifs");
    }
}
