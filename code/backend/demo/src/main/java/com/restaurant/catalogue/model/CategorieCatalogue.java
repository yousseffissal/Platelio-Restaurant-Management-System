package com.restaurant.catalogue.model;

/** Catégorie configurable. Le type reste le contrat fixe avec la cuisine. */
public record CategorieCatalogue(long id, String nom, CategorieProduit type,
                                 boolean actif, boolean parDefaut) {}
