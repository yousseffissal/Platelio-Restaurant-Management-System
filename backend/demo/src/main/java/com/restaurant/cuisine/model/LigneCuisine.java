package com.restaurant.cuisine.model;

import java.time.LocalDateTime;

/** Un plat à préparer, vu par la cuisine (ligne de commande + commande + produit + poste). */
public record LigneCuisine(long id, long commandeId, String commandeNumero, long produitId, String produitNom, String categorie,
                           int quantite, String instructions, EtatPreparation statut, LocalDateTime debutPreparation,
                           LocalDateTime finPreparation, Long posteId, String posteNom, LocalDateTime dateCommande,
                           int tempsEstimeMin, String modeConsommation, Integer tableNumero) {}
