package com.restaurant.personnel.model;

import com.restaurant.core.PasswordHasher;

public record Employe(long id, String matricule, String nom, String prenom, String telephone, String email,
        String motDePasse, RoleEmploye role, boolean actif, boolean disponibleLivraison) {
    public boolean authentifier(String clair) {
        return actif && PasswordHasher.matches(clair, motDePasse);
    }

    public boolean aPermission(Permission p) {
        return role.permissions().contains(p);
    }
}
