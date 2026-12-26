package com.restaurant.client.model;

/** Compte d'accès web, distinct de la fiche client et des comptes employés. */
public record CompteClient(long id, String emailConnexion, String motDePasseHash, boolean actif) {}
