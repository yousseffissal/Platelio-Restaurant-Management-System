package com.restaurant.commande.dto;

import com.restaurant.commande.model.Commande;
import com.restaurant.commande.model.HistoriqueCommande;
import com.restaurant.commande.model.LigneCommande;
import java.util.List;

public record CommandeDetailDto(
        Commande commande,
        List<LigneCommande> lignes,
        List<HistoriqueCommande> historique
) {}
