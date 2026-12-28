package com.restaurant.client.dto;

import com.restaurant.client.model.Client;

public record ClientDto(long id, String nom, String prenom, String telephone, String email, String adresse) {
    public static ClientDto from(Client c) {
        return new ClientDto(c.id(), c.nom(), c.prenom(), c.telephone(), c.email(), c.adresse());
    }
}
