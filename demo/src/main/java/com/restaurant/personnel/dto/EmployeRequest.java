package com.restaurant.personnel.dto;

import com.restaurant.core.exception.ValidationException;
import com.restaurant.personnel.model.RoleEmploye;

public record EmployeRequest(String matricule, String nom, String prenom, String telephone, String email,
        String motDePasse, RoleEmploye role, boolean disponibleLivraison) {
    public void validate(boolean creation) {
        if (vide(matricule) || vide(nom) || vide(prenom) || vide(email) || !email.contains("@") || role == null)
            throw new ValidationException("Matricule, nom, prénom, email et rôle valides obligatoires");
        if ((creation || motDePasse != null) && (motDePasse == null || motDePasse.length() < 8))
            throw new ValidationException("Mot de passe : 8 caractères minimum");
    }
    private static boolean vide(String s) { return s == null || s.isBlank(); }
}
