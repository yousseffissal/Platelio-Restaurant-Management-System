package com.restaurant.client.dto;

import com.restaurant.client.model.Client;
import com.restaurant.client.model.CompteClient;
import com.restaurant.core.Role;

/** Ne jamais exposer le hash du compte dans les réponses HTTP. */
public record ClientProfilDto(long id, String nom, String prenom, String telephone,
                              String email, String adresse, Role role) {
    public static ClientProfilDto from(Client client, CompteClient compte) {
        return new ClientProfilDto(client.id(), client.nom(), client.prenom(),
                client.telephone(), compte.emailConnexion(), client.adresse(), Role.CLIENT);
    }
}
