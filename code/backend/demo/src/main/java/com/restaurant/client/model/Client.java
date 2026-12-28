package com.restaurant.client.model;

import com.restaurant.core.exception.ValidationException;

/** L'historique des commandes d'un client est fourni par ClientService, pas par le modèle. */
public record Client(long id, String nom, String prenom, String telephone, String email, String adresse) {
    public Client {
        if (nom == null || nom.isBlank()) throw new ValidationException("Nom du client obligatoire");
    }

    public String nomComplet() {
        return prenom == null || prenom.isBlank() ? nom : prenom + " " + nom;
    }
}
