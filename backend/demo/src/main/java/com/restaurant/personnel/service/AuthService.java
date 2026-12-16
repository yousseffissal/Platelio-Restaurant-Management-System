package com.restaurant.personnel.service;

import com.restaurant.core.AuthUser;
import com.restaurant.core.JwtService;
import com.restaurant.core.exception.UnauthorizedException;
import com.restaurant.personnel.dao.EmployeRepository;
import com.restaurant.personnel.dto.EmployeDto;
import com.restaurant.personnel.dto.LoginRequest;
import com.restaurant.personnel.model.Employe;
import java.util.Map;

import com.restaurant.core.AuthUserResolver;

public class AuthService implements AuthUserResolver {
    private final EmployeRepository repo;
    private final JwtService jwt;

    @Override
    public AuthUser resolve(long id) {

        Employe e = repo.findById(id)
                .filter(Employe::actif)
                .orElseThrow(() -> new UnauthorizedException(
                        "Compte inexistant ou inactif"));

        return new AuthUser(
                e.id(),
                e.role().toRole());
    }

    public AuthService(EmployeRepository repo, JwtService jwt) {
        this.repo = repo;
        this.jwt = jwt;
    }

    public Map<String, Object> login(LoginRequest r) {
        Employe e = repo.findByIdentifiant(r.identifiant()).filter(x -> x.authentifier(r.motDePasse()))
                .orElseThrow(() -> new UnauthorizedException("Identifiants incorrects"));
        return Map.of("token", jwt.generate(new AuthUser(e.id(), e.role().toRole())), "profil", EmployeDto.from(e));
    }

    public Map<String, Object> moi(long id) {
        Employe e = repo.findById(id).filter(Employe::actif)
                .orElseThrow(() -> new UnauthorizedException("Compte inactif"));
        return Map.of("profil", EmployeDto.from(e), "permissions", e.role().permissions());
    }
}
