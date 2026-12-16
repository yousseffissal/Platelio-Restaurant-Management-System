package com.restaurant.personnel.dao;

import com.restaurant.personnel.dto.EmployeRequest;
import com.restaurant.personnel.model.Employe;
import com.restaurant.personnel.model.RoleEmploye;
import java.util.List;
import java.util.Optional;

public interface EmployeRepository {
    Optional<Employe> findById(Long id);
    Optional<Employe> lockById(long id);
    Optional<Employe> findByIdentifiant(String identifiant);
    List<Employe> lister(RoleEmploye role, int limite, int decalage);
    long compter(RoleEmploye role);
    List<Employe> livreursDisponibles();
    long creer(EmployeRequest r, String hash);
    void modifier(long id, EmployeRequest r, String hash);
    void activer(long id, boolean actif);
}
