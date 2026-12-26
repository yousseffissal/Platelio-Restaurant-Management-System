CREATE TABLE IF NOT EXISTS ligne_commande_ingredient (
 ligne_commande_id BIGINT NOT NULL,
 ingredient_id BIGINT NOT NULL,
 quantite DECIMAL(18,3) NOT NULL,
 selectionne BOOLEAN NOT NULL DEFAULT TRUE,
 PRIMARY KEY(ligne_commande_id, ingredient_id),
 FOREIGN KEY(ligne_commande_id) REFERENCES ligne_commande(id) ON DELETE CASCADE,
 FOREIGN KEY(ingredient_id) REFERENCES ingredient(id)
) ENGINE=InnoDB;
-- Backfill only pending lines. Run once, with the backend stopped.
INSERT INTO ligne_commande_ingredient(ligne_commande_id, ingredient_id, quantite, selectionne)
SELECT lc.id, lr.ingredient_id, lr.quantite_necessaire * lc.quantite, TRUE
FROM ligne_commande lc JOIN recette r ON r.produit_id=lc.produit_id
JOIN ligne_recette lr ON lr.recette_id=r.id
JOIN commande c ON c.id=lc.commande_id
WHERE lc.statut_preparation='EN_ATTENTE' AND c.statut='EN_ATTENTE';
