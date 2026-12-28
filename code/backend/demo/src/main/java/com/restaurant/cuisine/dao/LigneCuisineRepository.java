package com.restaurant.cuisine.dao;

import com.restaurant.cuisine.model.LigneCuisine;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface LigneCuisineRepository {
    Optional<LigneCuisine> findById(Long id);
    /** Verrouille la ligne (et seulement elle) pour la transaction. */
    Optional<LigneCuisine> lockById(long id);
    /** Verrouille la commande : sérialise deux plats terminés en même temps. */
    void lockCommande(long commandeId);
    /** Lignes des commandes confirmées ou en préparation, filtrables par nom de poste. */
    List<LigneCuisine> file(String poste);
    List<LigneCuisine> parCommande(long commandeId);
    /** Poste de la catégorie ayant la charge la plus faible. */
    Optional<Long> choisirPoste(String categorie);
    void affecter(long ligneId, long posteId);
    void ajusterCharge(long posteId, int delta);
    void demarrer(long ligneId, LocalDateTime debut);
    void terminer(long ligneId, LocalDateTime fin);
}
