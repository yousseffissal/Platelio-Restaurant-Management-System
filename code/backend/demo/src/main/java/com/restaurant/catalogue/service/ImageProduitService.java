package com.restaurant.catalogue.service;

import com.restaurant.catalogue.dao.ProduitRepository;
import com.restaurant.catalogue.media.ProduitImageStorage;
import com.restaurant.catalogue.model.Produit;
import com.restaurant.core.Database;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.personnel.service.JournalService;
import java.util.Objects;

/** Coordonne le stockage du fichier, la référence en base et le journal. */
/** Coordonne la validation et le stockage des images de produits. */
public class ImageProduitService {
    private final ProduitRepository produits;
    private final ProduitImageStorage storage;
    private final Database db;
    private final JournalService journal;

    private record Changement(String ancienne, Produit produit) {}

    public ImageProduitService(ProduitRepository produits, ProduitImageStorage storage,
            Database db, JournalService journal) {
        this.produits = produits;
        this.storage = storage;
        this.db = db;
        this.journal = journal;
    }

    public Produit televerser(long id, byte[] image, long auteur) {
        verifierId(id);
        produits.findById(id).orElseThrow(() -> new NotFoundException("Produit introuvable"));

        // Décodage et écriture avant transaction, pour ne pas retenir de verrou pendant l'encodage.
        String nouvelle = storage.enregistrer(image);
        Changement changement;
        try {
            changement = db.inTransaction(() -> {
                Produit avant = verrouiller(id);
                produits.changerImage(id, nouvelle);
                journal.enregistrer(auteur, avant.imageUrl() == null
                        ? "PRODUIT_IMAGE_AJOUTEE" : "PRODUIT_IMAGE_REMPLACEE",
                        "Produit " + id + " — " + avant.nom());
                return new Changement(avant.imageUrl(), avant.avecImage(nouvelle));
            });
        } catch (RuntimeException e) {
            // Si le commit a échoué, ne retirer le nouveau fichier que si la référence
            // persistée ne le désigne pas. Si MySQL n'est pas joignable, conserver le fichier.
            try {
                boolean referencee = produits.findById(id)
                        .map(p -> Objects.equals(p.imageUrl(), nouvelle)).orElse(false);
                if (!referencee) storage.supprimerSiGeree(nouvelle);
            } catch (RuntimeException verification) {
                System.err.println("Fichier conservé : impossible de vérifier la référence après l'échec");
            }
            throw e;
        }

        // Uniquement après le commit réussi, jamais avant.
        if (!Objects.equals(changement.ancienne(), nouvelle))
            storage.supprimerSiGeree(changement.ancienne());
        return changement.produit();
    }

    public void supprimer(long id, long auteur) {
        verifierId(id);
        String ancienne = db.inTransaction(() -> {
            Produit avant = verrouiller(id);
            if (avant.imageUrl() != null) {
                produits.changerImage(id, null);
                journal.enregistrer(auteur, "PRODUIT_IMAGE_SUPPRIMEE",
                        "Produit " + id + " — " + avant.nom());
            }
            return avant.imageUrl();
        });
        storage.supprimerSiGeree(ancienne);
    }

    public ProduitImageStorage.Image lire(String nom) {
        return storage.lire(nom);
    }

    private Produit verrouiller(long id) {
        return produits.lockById(id)
                .orElseThrow(() -> new NotFoundException("Produit introuvable"));
    }

    private static void verifierId(long id) {
        if (id <= 0) throw new ValidationException("Identifiant produit invalide");
    }
}
