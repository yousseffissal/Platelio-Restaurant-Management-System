package com.restaurant.fournisseur.model;

import java.math.BigDecimal;

public record LigneCommandeFournisseur(long id, long commandeId, long ingredientId, BigDecimal quantiteCommandee,
                                       BigDecimal quantiteRecue, BigDecimal prixUnitaireAchat) {
    /** Reste à recevoir (négatif en cas de sur-livraison). */
    public BigDecimal getEcartQuantite() { return quantiteCommandee.subtract(quantiteRecue); }
}
