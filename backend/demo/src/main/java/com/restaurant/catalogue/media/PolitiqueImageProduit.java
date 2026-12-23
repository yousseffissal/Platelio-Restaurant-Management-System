package com.restaurant.catalogue.media;

import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.ValidationException;

/** Protège l'affectation des fichiers gérés : seul l'endpoint image peut écrire leur chemin. */
public final class PolitiqueImageProduit {
    private PolitiqueImageProduit() {}

    public static void verifierCreation(String image) {
        if (ProduitImageStorage.estUrlGeree(image))
            throw new ValidationException("Téléverser l'image après la création du produit");
    }

    public static String imagePourModification(String avant, String demandee) {
        // Un PUT sans image ne doit pas effacer une image ajoutée par un autre écran.
        if (demandee == null || demandee.equals(avant)) return avant;

        if (ProduitImageStorage.estUrlGeree(avant))
            throw new BusinessException("Utiliser la route image pour remplacer ou supprimer l'image téléversée");
        if (ProduitImageStorage.estUrlGeree(demandee))
            throw new ValidationException("L'association d'une image téléversée nécessite la route image");
        return demandee;
    }
}
