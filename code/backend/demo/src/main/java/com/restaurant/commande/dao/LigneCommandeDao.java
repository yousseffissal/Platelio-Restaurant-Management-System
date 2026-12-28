package com.restaurant.commande.dao;

import com.restaurant.commande.dto.LigneCommandeRequest;
import com.restaurant.commande.model.LigneCommande;
import com.restaurant.commande.model.StatutPreparation;
import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import java.time.LocalDateTime;
import java.util.List;

public class LigneCommandeDao extends GenericDao<LigneCommande, Long> {

    public LigneCommandeDao(Database db) {
        super(db, "ligne_commande", rs -> new LigneCommande(
                rs.getLong("id"),
                rs.getLong("commande_id"),
                rs.getLong("produit_id"),
                rs.getObject("poste_cuisine_id", Long.class),
                rs.getInt("quantite"),
                rs.getBigDecimal("prix_unitaire_applique"),
                rs.getString("instructions_particulieres"),
                StatutPreparation.valueOf(rs.getString("statut_preparation")),
                rs.getObject("debut_preparation", LocalDateTime.class),
                rs.getObject("fin_preparation", LocalDateTime.class)
        ));
    }

    public List<LigneCommande> findByCommandeId(long commandeId) {
        return query("SELECT * FROM ligne_commande WHERE commande_id = ? ORDER BY id", commandeId);
    }

    public long creer(long commandeId, LigneCommandeRequest l) {
        var recette = new com.restaurant.catalogue.dao.RecetteDao(db).lire(List.of(l.produitId())).getOrDefault(l.produitId(),
                List.of());
        var exclus = new java.util.HashSet<Long>(l.ingredientsExclus() == null ? List.of() : l.ingredientsExclus());
        for (Long exclu : exclus) {
            var ingredient = recette.stream().filter(i -> i.ingredientId().equals(exclu)).findFirst()
                    .orElseThrow(() -> new com.restaurant.core.exception.ValidationException("Ingrédient hors recette"));
            if (!ingredient.retirable()) throw new com.restaurant.core.exception.ValidationException("Ingrédient indispensable : " + ingredient.designation());
        }
        long id = insert(
                """
                INSERT INTO ligne_commande (
                    commande_id,
                    produit_id,
                    poste_cuisine_id,
                    quantite,
                    prix_unitaire_applique,
                    instructions_particulieres,
                    statut_preparation
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                commandeId,
                l.produitId(),
                l.posteCuisineId(),
                l.quantite(),
                l.prixUnitaireApplique(),
                l.instructionsParticulieres(),
                StatutPreparation.EN_ATTENTE.name()
        );
        var noms = new java.util.ArrayList<String>();
        for (var ingredient : recette) {
            boolean choisi = !exclus.remove(ingredient.ingredientId());
            if (!choisi) noms.add(ingredient.designation());
            update("INSERT INTO ligne_commande_ingredient(ligne_commande_id, ingredient_id, quantite, selectionne) VALUES (?,?,?,?)",
                    id, ingredient.ingredientId(), ingredient.quantite().multiply(java.math.BigDecimal.valueOf(l.quantite())),
                    choisi);
        }
        if (!exclus.isEmpty()) throw new com.restaurant.core.exception.ValidationException("Ingredient hors recette");
        if (!noms.isEmpty()) {
            String texte = (l.instructionsParticulieres() == null ? "" : l.instructionsParticulieres() + " | ") + "Sans : " + String.join(", ",
                    noms);
            if (texte.length() > 255) throw new com.restaurant.core.exception.ValidationException("Instructions trop longues");
            update("UPDATE ligne_commande SET instructions_particulieres = ? WHERE id = ?", texte, id);
        }
        return id;
    }

    // Le suivi global et celui des lignes avancent dans la même transaction.
    public void demarrerPreparation(long commandeId) {
        update("UPDATE ligne_commande SET statut_preparation = 'EN_PREPARATION', debut_preparation = CURRENT_TIMESTAMP WHERE commande_id = ? AND statut_preparation = 'EN_ATTENTE'",
                commandeId);
    }

    public void terminerPreparation(long commandeId) {
        update("UPDATE ligne_commande SET statut_preparation = 'PRETE', fin_preparation = CURRENT_TIMESTAMP WHERE commande_id = ? AND statut_preparation = 'EN_PREPARATION'",
                commandeId);
    }

    public void annulerEnAttente(long commandeId) {
        update(
                "UPDATE ligne_commande SET statut_preparation = ? WHERE commande_id = ? AND statut_preparation IN ('EN_ATTENTE', 'EN_PREPARATION')",
                StatutPreparation.ANNULEE.name(),
                commandeId
        );
    }
}
