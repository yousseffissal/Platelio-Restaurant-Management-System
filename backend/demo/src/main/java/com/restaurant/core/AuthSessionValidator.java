package com.restaurant.core;

/** Vérifie une session persistée sans coupler le Core au module Personnel. */
@FunctionalInterface
public interface AuthSessionValidator {
    void validate(JwtService.Claims claims);
}
