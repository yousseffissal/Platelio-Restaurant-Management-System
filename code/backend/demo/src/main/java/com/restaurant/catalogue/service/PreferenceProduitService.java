package com.restaurant.catalogue.service;

import com.restaurant.catalogue.dao.PreferenceProduitDao;
import com.restaurant.catalogue.dao.ProduitDao;
import com.restaurant.catalogue.dto.EvaluationClientDto;
import com.restaurant.catalogue.dto.EvaluationRequest;
import com.restaurant.catalogue.dto.ProduitPublicDto;
import com.restaurant.catalogue.model.Produit;
import com.restaurant.core.Database;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.core.exception.ValidationException;
import java.util.List;
import java.util.Map;

/** Gère les favoris et les évaluations des produits. */
public class PreferenceProduitService {
    private final PreferenceProduitDao preferences;
    private final ProduitDao produits;
    private final CatalogueService catalogue;
    private final Database db;

    public PreferenceProduitService(PreferenceProduitDao preferences, ProduitDao produits,
            CatalogueService catalogue, Database db) {
        this.preferences = preferences;
        this.produits = produits;
        this.catalogue = catalogue;
        this.db = db;
    }

    public List<ProduitPublicDto> favoris(long clientId) {
        return catalogue.enrichir(produits.listerFavoris(clientId));
    }

    public ProduitPublicDto ajouterFavori(long clientId, long produitId) {
        verifierId(produitId);
        return db.inTransaction(() -> {
            Produit produit = verrouiller(produitId, true);
            preferences.ajouterFavori(clientId, produitId);
            return ProduitPublicDto.from(produit, preferences.statistiques(produitId));
        });
    }

    public void retirerFavori(long clientId, long produitId) {
        verifierId(produitId);
        preferences.retirerFavori(clientId, produitId);
    }

    public Map<Long, Integer> notes(long clientId) {
        return preferences.notesClient(clientId);
    }

    public EvaluationClientDto noter(long clientId, long produitId, EvaluationRequest request) {
        verifierId(produitId);
        int note = request.valeur();
        return db.inTransaction(() -> {
            // Le verrou produit sérialise les votes pour ce plat jusqu'au calcul du résultat.
            verrouiller(produitId, true);
            preferences.noter(clientId, produitId, note);
            return EvaluationClientDto.from(produitId, note, preferences.statistiques(produitId));
        });
    }

    public EvaluationClientDto retirerNote(long clientId, long produitId) {
        verifierId(produitId);
        return db.inTransaction(() -> {
            verrouiller(produitId, false);
            preferences.retirerNote(clientId, produitId);
            return EvaluationClientDto.from(produitId, 0, preferences.statistiques(produitId));
        });
    }

    private Produit verrouiller(long id, boolean disponible) {
        return produits.lockById(id)
                .filter(p -> !disponible || p.disponible())
                .orElseThrow(() -> new NotFoundException("Produit introuvable ou indisponible"));
    }

    private static void verifierId(long id) {
        if (id <= 0) throw new ValidationException("Identifiant produit invalide");
    }
}
