package com.restaurant.client.dto;

public record ClientInscriptionRequest(String nom, String prenom, String telephone,
                                       String email, String adresse, String motDePasse) {
    public ClientRequest fiche() {
        var r = new ClientRequest(nom == null ? null : nom.strip(),
                prenom == null ? null : prenom.strip(), telephone,
                ClientLoginRequest.normaliserEmail(email), adresse);
        r.validate();
        ClientLoginRequest.verifierMotDePasse(motDePasse, true);
        return r;
    }
}
