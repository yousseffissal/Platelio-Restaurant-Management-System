package com.restaurant.catalogue.handler;

import com.restaurant.catalogue.media.MultipartImage;
import com.restaurant.catalogue.media.ProduitImageStorage;
import com.restaurant.catalogue.service.ImageProduitService;
import com.restaurant.core.Role;
import com.restaurant.core.Router;

public class ProduitImageHandler {
    public ProduitImageHandler(Router r, ImageProduitService images) {
        r.post("/api/produits/{id}/image", Role.RESPONSABLE, c -> {
            byte[] fichier = MultipartImage.extraire(c.header("Content-Type"),
                    c.rawBody(MultipartImage.MAX_REQUEST_BYTES));
            c.noStore().json(images.televerser(c.pathLong("id"), fichier, c.currentUser().id()));
        });

        r.delete("/api/produits/{id}/image", Role.RESPONSABLE, c -> {
            images.supprimer(c.pathLong("id"), c.currentUser().id());
            c.noContent();
        });

        // Ce chemin ne sert que des images publiques normalisées, jamais un dossier arbitraire.
        r.get(ProduitImageStorage.URL_PREFIX + "{nom}", Role.PUBLIC, c -> {
            var image = images.lire(c.pathParam("nom"));
            c.noStore().binary(image.bytes(), image.contentType());
        });
    }
}
