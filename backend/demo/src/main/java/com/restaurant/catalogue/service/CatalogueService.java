package com.restaurant.catalogue.service;

import com.restaurant.catalogue.dao.ProduitRepository;
import com.restaurant.catalogue.dao.RecetteDao;
import com.restaurant.catalogue.dao.PromotionProduitDao;
import com.restaurant.catalogue.dao.PreferenceProduitDao;
import com.restaurant.catalogue.dto.ProduitPublicDto;
import com.restaurant.catalogue.dto.StatistiquesEvaluation;
import com.restaurant.catalogue.media.PolitiqueImageProduit;
import com.restaurant.catalogue.dto.ProduitRequest;
import com.restaurant.catalogue.model.CategorieProduit;
import com.restaurant.catalogue.model.Produit;
import com.restaurant.core.Database;
import com.restaurant.core.PageResult;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.personnel.service.JournalService;
import java.math.BigDecimal;
import java.util.List;

public class CatalogueService {
    private final ProduitRepository produits;
    private final Database db;
    private final JournalService journal;
    private final CategorieService categories;
    private final PreferenceProduitDao preferences;
    private final RecetteDao recettes;
    private final PromotionProduitDao promotions;

    public CatalogueService(ProduitRepository produits, Database db, JournalService journal, CategorieService categories,
                            PreferenceProduitDao preferences) {
        this.produits = produits;
        this.db = db;
        this.journal = journal;
        this.categories = categories;
        this.preferences = preferences;
        this.recettes = new RecetteDao(db);
        this.promotions = new PromotionProduitDao(db);
    }

    public PageResult<ProduitPublicDto> listerPublic(String q, CategorieProduit categorie, Long categorieId, int page, int taille) {
        return listerPublic(q, categorie, categorieId, null, null, page, taille);
    }

    public PageResult<ProduitPublicDto> listerPublic(String q, CategorieProduit categorie, Long categorieId,
            Boolean special, Boolean promotion, int page, int taille) {
        var resultat = rechercher(q, categorie, categorieId, true, special, promotion, page, taille);
        return new PageResult<>(enrichir(resultat.elements()), resultat.page(),
                resultat.taille(), resultat.total());
    }

    public PageResult<Produit> listerAdministration(String q, CategorieProduit categorie,
                                                    Long categorieId, Boolean disponible, int page, int taille) {
        return listerAdministration(q, categorie, categorieId, disponible, null, null, page, taille);
    }

    public PageResult<Produit> listerAdministration(String q, CategorieProduit categorie, Long categorieId,
            Boolean disponible, Boolean special, Boolean promotion, int page, int taille) {
        return rechercher(q, categorie, categorieId, disponible, special, promotion, page, taille);
    }

    private PageResult<Produit> rechercher(String q, CategorieProduit categorie,
                                           Long categorieId, Boolean disponible, Boolean special, Boolean promotion, int page, int taille) {
        if (categorieId != null && categorieId <= 0)
            throw new ValidationException("Identifiant catégorie invalide");
        if (page < 1 || page > 100000)
            throw new ValidationException("page : entre 1 et 100000");
        if (taille < 1 || taille > 100)
            throw new ValidationException("taille : entre 1 et 100");
        String texte = q == null || q.isBlank() ? null : q.strip();
        if (texte != null && texte.length() > 120)
            throw new ValidationException("Recherche : 120 caractères maximum");

        return produits.rechercher(texte, categorie, categorieId, disponible, special, promotion, page, taille);
    }

    public List<ProduitPublicDto> tendances(int limite) {
        if (limite < 1 || limite > 20) throw new ValidationException("limite : entre 1 et 20");
        return enrichir(produits.tendances(limite));
    }

    public List<ProduitPublicDto> nouveautes(int limite) {
        if (limite < 1 || limite > 20) throw new ValidationException("limite : entre 1 et 20");
        return enrichir(produits.nouveautes(limite));
    }

    public ProduitPublicDto getPublic(long id) {
        verifierId(id);
        Produit produit = produits.findById(id)
                .filter(Produit::disponible)
                .orElseThrow(() -> new NotFoundException("Produit introuvable"));
        return ProduitPublicDto.from(produit, preferences.statistiques(id));
    }

    // Réutilisé par la liste privée des favoris.
    List<ProduitPublicDto> enrichir(List<Produit> liste) {
        var stats = preferences.statistiques(liste.stream().map(Produit::id).toList());
        return liste.stream()
                .map(p -> ProduitPublicDto.from(p, stats.getOrDefault(p.id(), StatistiquesEvaluation.VIDE)))
                .toList();
    }

    public Produit getAdministration(long id) {
        verifierId(id);
        return produits.findById(id)
                .orElseThrow(() -> new NotFoundException("Produit introuvable"));
    }

    public Produit creer(ProduitRequest request, long auteurId) {
        return db.inTransaction(() -> {
            Produit produit = request.versProduit(0, categories.resoudre(request.categorieId(), request.categorie()));
            PolitiqueImageProduit.verifierCreation(produit.imageUrl());
            long id = produits.creer(produit);
            recettes.remplacer(id, request.recette());
            promotions.modifier(id, request.remisePourcentage(),
                    request.quantiteMinPromotion() == null ? 1 : request.quantiteMinPromotion());
            journal.enregistrer(auteurId, "PRODUIT_CREE", "Produit " + id + " — " + produit.nom());
            return getAdministration(id);
        });
    }

    public Produit modifier(long id, ProduitRequest request, long auteurId) {
        verifierId(id);
        return db.inTransaction(() -> {
            Produit avant = verrouiller(id);
            // Un ancien PUT avec le même type préserve la catégorie dynamique actuelle.
            Long cible = request.categorieId() == null && request.categorie() == avant.categorie()
                    ? Long.valueOf(avant.categorieId()) : request.categorieId();
            Produit produit = request.versProduit(id, categories.resoudre(cible, request.categorie()));
            produit = produit.avecImage(PolitiqueImageProduit.imagePourModification(avant.imageUrl(), produit.imageUrl()));
            produit = produit.avecCatalogue(request.estSpecial() == null ? avant.estSpecial() : request.estSpecial(),
                    avant.remiseConfiguree(), avant.quantiteMinRemiseConfiguree(), avant.promotions(), avant.recette());
            if (!avant.equals(produit)) produits.modifier(produit);
            recettes.remplacer(id, request.recette());
            // Un PUT ancien qui omet le seuil conserve la configuration existante.
            BigDecimal remise = request.remisePourcentage() == null ? avant.remiseConfiguree() : request.remisePourcentage();
            int quantiteMin = request.quantiteMinPromotion() == null ? avant.quantiteMinRemiseConfiguree()
                    : request.quantiteMinPromotion();
            if (remise.compareTo(avant.remiseConfiguree()) != 0
                    || (remise.signum() > 0 && quantiteMin != avant.quantiteMinRemiseConfiguree()))
                promotions.modifier(id, remise, quantiteMin);
            Produit apres = getAdministration(id);
            if (!avant.equals(apres))
                journal.enregistrer(auteurId, "PRODUIT_MODIFIE",
                        "Produit " + id + " — " + apres.nom()
                                + " | Prix : " + avant.prixEffectif() + " -> " + apres.prixEffectif()
                                + " | Remise : " + apres.remiseConfiguree() + "% dès " + apres.quantiteMinRemiseConfiguree()
                                + " unité(s) | Spécial : " + apres.estSpecial());
            return apres;
        });
    }

    public Produit changerDisponibilite(long id, boolean disponible, long auteurId) {
        verifierId(id);
        return db.inTransaction(() -> {
            Produit avant = verrouiller(id);
            if (avant.disponibleManuellement() != disponible) {
                produits.changerDisponibilite(id, disponible);
                journal.enregistrer(auteurId, disponible ? "PRODUIT_DISPONIBLE" : "PRODUIT_INDISPONIBLE",
                        "Produit " + id + " — " + avant.nom());
            }
            return getAdministration(id);
        });
    }

    /**
     * Contrat partagé avec Commande : doit être appelé dans la transaction
     * de création, afin de conserver le verrou jusqu'à l'insertion des lignes.
     */
    public Produit verifierPourCommande(long id, long quantite, BigDecimal prixAttendu) {
        verifierId(id);
        Produit p = produits.lockById(id)
                .orElseThrow(() -> new ValidationException("Produit introuvable : " + id));
        if (!p.disponible())
            throw new BusinessException("Produit indisponible : " + id);
        if (quantite < 1) throw new ValidationException("Quantité invalide : " + id);
        if (prixAttendu == null || p.prixPourQuantite(quantite).compareTo(prixAttendu) != 0)
            throw new BusinessException("Prix du produit modifié ou quantité insuffisante pour la remise : " + id);
        return p;
    }

    private Produit verrouiller(long id) {
        return produits.lockById(id)
                .orElseThrow(() -> new NotFoundException("Produit introuvable"));
    }

    private static void verifierId(long id) {
        if (id <= 0) throw new ValidationException("Identifiant produit invalide");
    }
}
