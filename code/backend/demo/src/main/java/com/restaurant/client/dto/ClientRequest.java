package com.restaurant.client.dto;

import com.restaurant.core.exception.ValidationException;

public record ClientRequest(String nom, String prenom, String telephone, String email, String adresse) {
    public void validate() {
        if (nom == null || nom.isBlank()) throw new ValidationException("Nom obligatoire");
        if (prenom == null || prenom.isBlank()) throw new ValidationException("Prénom obligatoire");
        longueur(nom, 80, "Nom");
        longueur(prenom, 80, "Prénom");
        longueur(telephone, 20, "Téléphone");
        longueur(email, 120, "Email");
        longueur(adresse, 255, "Adresse");
        if (email != null && !email.isBlank() && !email.contains("@")) throw new ValidationException("Email invalide");
    }

    private static void longueur(String valeur, int max, String champ) {
        if (valeur != null && valeur.length() > max)
            throw new ValidationException(champ + " : " + max + " caractères maximum");
    }

    /** Un email vide est stocké NULL : il ne viole pas la contrainte d'unicité. */
    public String emailOuNull() {
        return email == null || email.isBlank() ? null : email.trim();
    }
}
