package com.restaurant.fournisseur.dto;

import com.restaurant.fournisseur.model.LigneCommandeFournisseur;
import java.math.BigDecimal;

public record LigneDto(long id, long ingredientId, BigDecimal quantiteCommandee, BigDecimal quantiteRecue,
        BigDecimal ecart, BigDecimal prixUnitaireAchat) {
    public static LigneDto from(LigneCommandeFournisseur l) {
        return new LigneDto(l.id(), l.ingredientId(), l.quantiteCommandee(), l.quantiteRecue(), l.getEcartQuantite(),
                l.prixUnitaireAchat());
    }
}
