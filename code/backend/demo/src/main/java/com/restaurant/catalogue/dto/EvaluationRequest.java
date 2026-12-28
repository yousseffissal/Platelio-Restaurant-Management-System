package com.restaurant.catalogue.dto;

import com.restaurant.core.exception.ValidationException;

public record EvaluationRequest(Integer note) {
    public int valeur() {
        if (note == null || note < 1 || note > 5)
            throw new ValidationException("La note doit être un entier entre 1 et 5");
        return note;
    }
}
