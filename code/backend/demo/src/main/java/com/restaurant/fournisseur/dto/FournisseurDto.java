package com.restaurant.fournisseur.dto;

import com.restaurant.fournisseur.model.Fournisseur;

public record FournisseurDto(long id, String raisonSociale, String adresse, String telephone, String email,
        int delaiLivraisonJours) {
    public static FournisseurDto from(Fournisseur f) {
        return new FournisseurDto(f.id(), f.raisonSociale(), f.adresse(), f.telephone(), f.email(), f.delaiLivraisonJours());
    }
}
