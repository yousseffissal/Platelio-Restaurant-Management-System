package com.restaurant.personnel.model;

import java.util.Locale;

/** Catégories virtuelles déduites du type_action existant (sans modifier le schéma SQL). */
public enum JournalCategorie {
    TOUTES(null),
    AUTHENTIFICATION("SESSION!_%"),
    PERSONNEL("EMPLOYE!_%"),
    PLANNING("PLANNING!_%"),
    CATALOGUE("PRODUIT!_%"),
    CAISSE("CAISSE!_%"),
    STOCK("STOCK!_%");

    private final String motifSql;

    JournalCategorie(String motifSql) {
        this.motifSql = motifSql;
    }

    /** Motif LIKE avec ESCAPE '!' : le caractère _ est littéral. */
    public String motifSql() {
        return motifSql;
    }

    public static JournalCategorie fromParam(String valeur) {
        if (valeur == null || valeur.isBlank()) return TOUTES;
        return valueOf(valeur.strip().toUpperCase(Locale.ROOT));
    }
}
