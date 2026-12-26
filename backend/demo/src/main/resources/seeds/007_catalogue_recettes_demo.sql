-- Jeu de démonstration FACULTATIF : compositions et quantités fictives, à vérifier avant toute vente réelle.
-- Appliquer après 007_recettes_promotions.sql et 003_catalogue_demo.sql.
-- N'écrase ni recettes, ni images, ni promotions déjà configurées.
USE restaurant_db;
SET NAMES utf8mb4;
START TRANSACTION;

-- Deux variantes indépendantes ; ajouter leurs photos dans l'administration après import.
INSERT INTO produit(nom, description, prix_unitaire, categorie, categorie_id,
    disponible_manuellement, temps_preparation_estime_min, est_special)
SELECT 'Burger signature Platelio', 'Notre burger revisité avec une généreuse portion de bœuf, du fromage fondant et des oignons caramélisés.', 55.00, c.type, c.id, TRUE, 22, TRUE
FROM categorie_produit c WHERE c.code_base = 'PLAT'
AND NOT EXISTS (SELECT 1 FROM produit p WHERE p.nom = 'Burger signature Platelio');

INSERT INTO produit(nom, description, prix_unitaire, categorie, categorie_id,
    disponible_manuellement, temps_preparation_estime_min, est_special)
SELECT 'Pizza Margherita épicée', 'Une Margherita revisitée, avec mozzarella, basilic et piment pour un goût plus relevé.', 45.00, c.type, c.id, TRUE, 20, TRUE
FROM categorie_produit c WHERE c.code_base = 'PLAT'
AND NOT EXISTS (SELECT 1 FROM produit p WHERE p.nom = 'Pizza Margherita épicée');

DROP TEMPORARY TABLE IF EXISTS tmp_demo_recettes;
CREATE TEMPORARY TABLE tmp_demo_recettes (
  produit_nom VARCHAR(120), designation VARCHAR(120),
  quantite DECIMAL(10,3), unite VARCHAR(10),
  PRIMARY KEY(produit_nom, designation, unite)
);
INSERT INTO tmp_demo_recettes VALUES
('Salade marocaine', 'Tomates', 90, 'G'),
('Salade marocaine', 'Concombre', 70, 'G'),
('Salade marocaine', 'Oignons', 20, 'G'),
('Salade marocaine', 'Persil', 5, 'G'),
('Harira', 'Lentilles', 45, 'G'),
('Harira', 'Pois chiches', 50, 'G'),
('Harira', 'Tomates', 90, 'G'),
('Harira', 'Épices', 3, 'G'),
('Briouates au fromage', 'Feuilles de brick', 3, 'UNITE'),
('Briouates au fromage', 'Fromage', 75, 'G'),
('Salade César', 'Poulet grillé', 100, 'G'),
('Salade César', 'Salade verte', 100, 'G'),
('Salade César', 'Croûtons', 25, 'G'),
('Salade César', 'Parmesan', 15, 'G'),
('Tajine poulet citron', 'Poulet', 180, 'G'),
('Tajine poulet citron', 'Olives', 30, 'G'),
('Tajine poulet citron', 'Citron confit', 20, 'G'),
('Tajine poulet citron', 'Épices', 3, 'G'),
('Tajine kefta', 'Bœuf haché', 160, 'G'),
('Tajine kefta', 'Tomates', 120, 'G'),
('Tajine kefta', 'Œuf', 1, 'UNITE'),
('Tajine kefta', 'Épices', 3, 'G'),
('Couscous aux légumes', 'Semoule', 120, 'G'),
('Couscous aux légumes', 'Légumes de saison', 200, 'G'),
('Couscous aux légumes', 'Bouillon', 100, 'ML'),
('Poulet grillé', 'Poulet', 180, 'G'),
('Poulet grillé', 'Légumes de saison', 120, 'G'),
('Poulet grillé', 'Épices', 3, 'G'),
('Burger maison', 'Pain burger', 1, 'UNITE'),
('Burger maison', 'Bœuf haché', 120, 'G'),
('Burger maison', 'Fromage', 25, 'G'),
('Burger maison', 'Salade verte', 20, 'G'),
('Burger maison', 'Sauce maison', 20, 'G'),
('Pizza Margherita', 'Pâte à pizza', 1, 'PORTION'),
('Pizza Margherita', 'Sauce tomate', 80, 'G'),
('Pizza Margherita', 'Mozzarella', 100, 'G'),
('Pizza Margherita', 'Basilic', 5, 'G'),
('Pâtes au poulet', 'Pâtes', 120, 'G'),
('Pâtes au poulet', 'Poulet', 100, 'G'),
('Pâtes au poulet', 'Sauce crémeuse', 80, 'ML'),
('Frites maison', 'Pommes de terre', 180, 'G'),
('Frites maison', 'Huile', 15, 'ML'),
('Frites maison', 'Sel', 2, 'G'),
('Riz aux herbes', 'Riz', 100, 'G'),
('Riz aux herbes', 'Herbes fraîches', 10, 'G'),
('Fondant au chocolat', 'Chocolat', 45, 'G'),
('Fondant au chocolat', 'Farine', 25, 'G'),
('Fondant au chocolat', 'Œuf', 1, 'UNITE'),
('Fondant au chocolat', 'Beurre', 20, 'G'),
('Fondant au chocolat', 'Sucre', 20, 'G'),
('Mousse au citron', 'Citron', 50, 'G'),
('Mousse au citron', 'Crème', 80, 'ML'),
('Mousse au citron', 'Sucre', 15, 'G'),
('Salade de fruits', 'Fruits de saison', 200, 'G'),
('Thé à la menthe', 'Thé vert', 5, 'G'),
('Thé à la menthe', 'Menthe fraîche', 10, 'G'),
('Thé à la menthe', 'Eau', 250, 'ML'),
('Jus d’orange frais', 'Oranges', 350, 'G'),
('Citronnade maison', 'Citron', 60, 'G'),
('Citronnade maison', 'Menthe fraîche', 5, 'G'),
('Citronnade maison', 'Eau', 220, 'ML'),
('Café espresso', 'Café moulu', 9, 'G'),
('Café espresso', 'Eau', 30, 'ML'),
('Burger signature Platelio', 'Pain burger', 1, 'UNITE'),
('Burger signature Platelio', 'Bœuf haché', 150, 'G'),
('Burger signature Platelio', 'Fromage', 35, 'G'),
('Burger signature Platelio', 'Oignons caramélisés', 35, 'G'),
('Burger signature Platelio', 'Salade verte', 20, 'G'),
('Burger signature Platelio', 'Sauce maison', 25, 'G'),
('Pizza Margherita épicée', 'Pâte à pizza', 1, 'PORTION'),
('Pizza Margherita épicée', 'Sauce tomate', 80, 'G'),
('Pizza Margherita épicée', 'Mozzarella', 100, 'G'),
('Pizza Margherita épicée', 'Basilic', 5, 'G'),
('Pizza Margherita épicée', 'Piment', 5, 'G');

-- Seuls les produits de démo sans recette sont ciblés. Les noms ambigus sont ignorés.
DROP TEMPORARY TABLE IF EXISTS tmp_demo_cibles;
CREATE TEMPORARY TABLE tmp_demo_cibles (id BIGINT PRIMARY KEY, nom VARCHAR(120));
INSERT INTO tmp_demo_cibles
SELECT MIN(p.id), p.nom FROM produit p
JOIN (SELECT DISTINCT produit_nom FROM tmp_demo_recettes) d ON d.produit_nom=p.nom
LEFT JOIN recette r ON r.produit_id=p.id
GROUP BY p.nom HAVING COUNT(*)=1 AND COUNT(r.id)=0;

INSERT INTO ingredient(code, designation, unite_mesure)
SELECT DISTINCT CONCAT('DEMO-R-', LEFT(SHA2(CONCAT(d.designation, '|', d.unite), 256), 22)), d.designation, d.unite
FROM tmp_demo_recettes d JOIN tmp_demo_cibles t ON t.nom=d.produit_nom
WHERE NOT EXISTS (SELECT 1 FROM ingredient i WHERE i.designation=d.designation AND i.unite_mesure=d.unite)
AND NOT EXISTS (SELECT 1 FROM ingredient i WHERE i.code=CONCAT('DEMO-R-', LEFT(SHA2(CONCAT(d.designation, '|', d.unite), 256), 22)));

INSERT INTO recette(produit_id) SELECT id FROM tmp_demo_cibles;
INSERT INTO ligne_recette(recette_id, ingredient_id, quantite_necessaire, unite)
SELECT r.id, i.id, d.quantite, d.unite
FROM tmp_demo_recettes d JOIN tmp_demo_cibles t ON t.nom=d.produit_nom
JOIN recette r ON r.produit_id=t.id
JOIN (SELECT MIN(id) id, designation, unite_mesure FROM ingredient GROUP BY designation, unite_mesure) i
    ON i.designation=d.designation AND i.unite_mesure=d.unite;

-- Remises de démonstration éditables dans le formulaire Produit (ne réactive pas une remise désactivée).
DROP TEMPORARY TABLE IF EXISTS tmp_demo_remises;
CREATE TEMPORARY TABLE tmp_demo_remises (id BIGINT PRIMARY KEY, remise INT NOT NULL);
INSERT INTO tmp_demo_remises
SELECT MIN(p.id), CASE p.nom
  WHEN 'Burger maison' THEN 15 WHEN 'Pizza Margherita' THEN 10
  WHEN 'Fondant au chocolat' THEN 20 WHEN 'Citronnade maison' THEN 10 END
FROM produit p LEFT JOIN produit_promotion pp ON pp.produit_id=p.id
LEFT JOIN promotion pr ON pr.code=CONCAT('PLATELIO-P-',p.id)
WHERE p.nom IN ('Burger maison','Pizza Margherita','Fondant au chocolat','Citronnade maison')
GROUP BY p.nom HAVING COUNT(*)=1 AND COUNT(pp.promotion_id)=0 AND COUNT(pr.id)=0;
INSERT INTO promotion(code,libelle,pourcentage_remise,debut,fin,active)
SELECT CONCAT('PLATELIO-P-',id), CONCAT('Remise produit #',id), remise, CURRENT_TIMESTAMP,NULL,TRUE FROM tmp_demo_remises;
INSERT INTO produit_promotion(produit_id,promotion_id)
SELECT d.id, pr.id FROM tmp_demo_remises d JOIN promotion pr ON pr.code=CONCAT('PLATELIO-P-',d.id);

DROP TEMPORARY TABLE tmp_demo_remises;
DROP TEMPORARY TABLE tmp_demo_cibles;
DROP TEMPORARY TABLE tmp_demo_recettes;
COMMIT;
