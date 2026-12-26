package com.restaurant.fournisseur.dto;

public record EnvoiFournisseurDto(CommandeFournisseurDto commande, String lien, String message) {}
