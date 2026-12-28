package com.restaurant.core;

/** PUBLIC : sans jeton. TOUS : tout employé connecté (hors CLIENT). */
public enum Role {
    PUBLIC, TOUS, RESPONSABLE, SERVEUR, CUISINIER, CAISSIER, LIVREUR, CLIENT
}
