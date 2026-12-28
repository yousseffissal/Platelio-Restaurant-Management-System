package com.restaurant.personnel.dto;

import com.restaurant.core.exception.ValidationException;
import com.restaurant.personnel.model.RoleEmploye;

import java.nio.charset.StandardCharsets;

public record EmployeRequest(
    String matricule,
    String nom,
    String prenom,
    String telephone,
    String email,
    String motDePasse,
    RoleEmploye role,
    boolean disponibleLivraison
) {

    public void validate(boolean creation) {

        if (vide(matricule) || vide(nom)
                || vide(prenom) || vide(email)
                || role == null) {

            throw new ValidationException(
                "Matricule, nom, prénom, email et rôle obligatoires"
            );
        }

        verifierLongueur(matricule, 30, "Matricule");
        verifierLongueur(nom, 80, "Nom");
        verifierLongueur(prenom, 80, "Prénom");
        verifierLongueur(telephone, 20, "Téléphone");
        verifierLongueur(email, 120, "Email");

        if (!email.matches("^[^\\s@]+@[^\\s@]+$")) {

            throw new ValidationException(
                "Adresse email invalide"
            );
        }

        if (creation || motDePasse != null) {

            if (vide(motDePasse)
                    || motDePasse.length() < 8) {

                throw new ValidationException(
                    "Mot de passe : 8 caractères minimum"
                );
            }

            if (motDePasse.getBytes(
                    StandardCharsets.UTF_8).length > 72) {

                throw new ValidationException(
                    "Mot de passe : 72 octets maximum"
                );
            }
        }
    }

    private static boolean vide(String s) {

        return s == null || s.isBlank();
    }

    private static void verifierLongueur(
            String valeur, int max, String champ) {

        if (valeur != null && valeur.length() > max) {

            throw new ValidationException(
                champ + " : " + max + " caractères maximum"
            );
        }
    }
}
