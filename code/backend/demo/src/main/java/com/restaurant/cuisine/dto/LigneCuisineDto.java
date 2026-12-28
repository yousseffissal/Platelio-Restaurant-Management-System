package com.restaurant.cuisine.dto;

import com.restaurant.cuisine.model.EtatPreparation;
import com.restaurant.cuisine.model.LigneCuisine;
import java.time.LocalDateTime;
import java.util.List;

public record LigneCuisineDto(long id, long commandeId, String commandeNumero, long produitId, String produitNom,
        String categorie,
        int quantite, String instructions, List<String> options, String posteNom, EtatPreparation statut,
        LocalDateTime debutPreparation, LocalDateTime finPreparation, LocalDateTime dateCommande,
        int tempsPreparationMin, String modeConsommation, Integer tableNumero) {
    /** Options choisies : liste vide tant que le module commande ne les expose pas. */
    public static LigneCuisineDto from(LigneCuisine l) {
        return new LigneCuisineDto(l.id(), l.commandeId(), l.commandeNumero(), l.produitId(), l.produitNom(),
                l.categorie(), l.quantite(),
                l.instructions(), List.of(), l.posteNom(), l.statut(), l.debutPreparation(), l.finPreparation(),
                l.dateCommande(),
                l.tempsEstimeMin() > 0 ? l.tempsEstimeMin() : 15, l.modeConsommation(), l.tableNumero());
    }
}
