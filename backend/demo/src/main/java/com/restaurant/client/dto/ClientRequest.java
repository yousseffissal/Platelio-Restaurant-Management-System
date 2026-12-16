package com.restaurant.client.dto;

import com.restaurant.core.exception.ValidationException;

public record ClientRequest(String nom, String prenom, String telephone, String email, String adresse) {
    public void validate() {
        if (nom == null || nom.isBlank()) throw new ValidationException("Nom obligatoire");
        if (email != null && !email.isBlank() && !email.contains("@")) throw new ValidationException("Email invalide");
    }
    /** Un email vide est stocké NULL : il ne viole pas la contrainte d'unicité. */
    public String emailOuNull() { return email == null || email.isBlank() ? null : email.trim(); }
}
