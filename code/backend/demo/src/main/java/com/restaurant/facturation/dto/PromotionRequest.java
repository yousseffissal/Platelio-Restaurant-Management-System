package com.restaurant.facturation.dto;

import com.restaurant.core.exception.ValidationException;

public record PromotionRequest(String code) {
    public void validate() {
        if (code == null || code.isBlank()) {
            throw new ValidationException("Code promotion obligatoire");
        }
        if (code.length() > 30) {
            throw new ValidationException("Code promotion : 30 caractères maximum");
        }
    }
}
