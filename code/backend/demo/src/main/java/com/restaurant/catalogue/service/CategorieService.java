package com.restaurant.catalogue.service;

import com.restaurant.catalogue.dao.CategorieRepository;
import com.restaurant.catalogue.dto.CategorieRequest;
import com.restaurant.catalogue.model.CategorieCatalogue;
import com.restaurant.catalogue.model.CategorieProduit;
import com.restaurant.core.Database;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.personnel.service.JournalService;
import java.util.List;

/** Gère les catégories configurables du catalogue. */
public class CategorieService {
    private final CategorieRepository categories;
    private final Database db;
    private final JournalService journal;

    public CategorieService(CategorieRepository categories, Database db, JournalService journal) {
        this.categories = categories;
        this.db = db;
        this.journal = journal;
    }

    public List<CategorieCatalogue> listerPublic() {
        return categories.lister(true);
    }

    public List<CategorieCatalogue> listerAdministration() {
        return categories.lister(false);
    }

    public CategorieCatalogue get(long id) {
        verifierId(id);
        return categories.findById(id)
                .orElseThrow(() -> new NotFoundException("Catégorie introuvable"));
    }

    /** Avec l'ancien JSON (categorie=PLAT), utilise la catégorie de base du type.
     *  Avec categorieId, le type est déduit de la catégorie et ne peut pas être falsifié.
     */
    public CategorieCatalogue resoudre(Long categorieId, CategorieProduit ancienType) {
        if (categorieId != null) {
            CategorieCatalogue c = get(categorieId);
            if (ancienType != null && ancienType != c.type())
                throw new ValidationException("Le type ne correspond pas à la catégorie");
            return c;
        }
        if (ancienType == null) throw new ValidationException("categorieId obligatoire");
        return categories.findParDefaut(ancienType)
                .orElseThrow(() -> new BusinessException("Catégorie de base absente : appliquer la migration 004"));
    }

    public CategorieCatalogue creer(CategorieRequest r, long auteur) {
        String nom = r.nomValide();
        CategorieProduit type = r.typeValide();

        return db.inTransaction(() -> {
            verifierNom(nom, 0);
            long id = categories.creer(nom, type);
            journal.enregistrer(auteur, "PRODUIT_CATEGORIE_CREE", detail(id, nom));
            return get(id);
        });
    }

    public CategorieCatalogue modifier(long id, CategorieRequest r, long auteur) {
        String nom = r.nomValide();
        CategorieProduit type = r.typeValide();
        return db.inTransaction(() -> {
            CategorieCatalogue avant = verrouiller(id);
            if (type != avant.type())
                throw new BusinessException("Le type d'une catégorie existante est immuable. Créez une autre catégorie.");
            verifierNom(nom, id);
            if (!avant.nom().equals(nom)) {
                categories.renommer(id, nom);
                journal.enregistrer(auteur, "PRODUIT_CATEGORIE_MODIFIE",
                        detail(id, avant.nom() + " -> " + nom));
            }
            return get(id);
        });
    }

    public CategorieCatalogue changerActivation(long id, boolean actif, long auteur) {
        return db.inTransaction(() -> {
            CategorieCatalogue avant = verrouiller(id);
            if (avant.actif() != actif) {
                categories.changerActivation(id, actif);
                journal.enregistrer(auteur, actif ? "PRODUIT_CATEGORIE_ACTIVE" : "PRODUIT_CATEGORIE_DESACTIVE",
                        detail(id, avant.nom()));
            }
            return get(id);
        });
    }

    private CategorieCatalogue verrouiller(long id) {
        verifierId(id);
        return categories.lockById(id)
                .orElseThrow(() -> new NotFoundException("Catégorie introuvable"));
    }

    private void verifierNom(String nom, long id) {
        categories.findByNom(nom).filter(c -> c.id() != id)
                .ifPresent(c -> {
            throw new BusinessException("Nom de catégorie déjà utilisé");
        });
    }

    private static void verifierId(long id) {
        if (id <= 0) throw new ValidationException("Identifiant catégorie invalide");
    }

    private static String detail(long id, String nom) {
        return "Catégorie " + id + " — " + nom;
    }
}
