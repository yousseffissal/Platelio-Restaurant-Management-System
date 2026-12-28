package com.restaurant.personnel.dto;

import com.restaurant.personnel.model.Employe;
import com.restaurant.personnel.model.RoleEmploye;

public record EmployeDto(long id, String matricule, String nom, String prenom, String telephone, String email,
        RoleEmploye role, boolean actif, boolean disponibleLivraison) {
    public static EmployeDto from(Employe e) {
        return new EmployeDto(e.id(), e.matricule(), e.nom(), e.prenom(), e.telephone(), e.email(), e.role(),
                e.actif(), e.disponibleLivraison());
    }
}
