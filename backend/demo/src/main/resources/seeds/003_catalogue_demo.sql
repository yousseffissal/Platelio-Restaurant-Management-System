-- Données fictives optionnelles pour une base de développement.
-- Ne supprime ni ne modifie les produits existants. Importer après les migrations 003 et 004.
USE restaurant_db;

INSERT INTO produit
    (nom, description, prix_unitaire, categorie, categorie_id, disponible_manuellement,
     temps_preparation_estime_min, image_url)
SELECT d.nom, d.description, d.prix, d.categorie, c.id, TRUE, d.preparation, NULL
FROM (
    SELECT 'Salade marocaine' AS nom, 'Tomates, concombre, oignons et persil' AS description,
        25.00 AS prix, 'ENTREE' AS categorie, 8 AS preparation
    UNION ALL SELECT 'Harira', 'Soupe traditionnelle aux lentilles et pois chiches', 22.00, 'ENTREE', 10
    UNION ALL SELECT 'Briouates au fromage', 'Feuilletés croustillants au fromage', 32.00, 'ENTREE', 12
    UNION ALL SELECT 'Salade César', 'Poulet grillé, salade, croûtons et parmesan', 49.00, 'ENTREE', 12
    UNION ALL SELECT 'Tajine poulet citron', 'Poulet mijoté aux olives et citron confit', 78.00, 'PLAT', 35
    UNION ALL SELECT 'Tajine kefta', 'Boulettes de bœuf, sauce tomate et œuf', 72.00, 'PLAT', 30
    UNION ALL SELECT 'Couscous aux légumes', 'Semoule, légumes de saison et bouillon', 65.00, 'PLAT', 30
    UNION ALL SELECT 'Poulet grillé', 'Poulet mariné aux épices et légumes', 68.00, 'PLAT', 25
    UNION ALL SELECT 'Burger maison', 'Bœuf grillé, fromage, salade et sauce maison', 59.00, 'PLAT', 18
    UNION ALL SELECT 'Pizza Margherita', 'Tomate, mozzarella et basilic', 55.00, 'PLAT', 18
    UNION ALL SELECT 'Pâtes au poulet', 'Pâtes, poulet et sauce crémeuse', 62.00, 'PLAT', 18
    UNION ALL SELECT 'Frites maison', 'Pommes de terre croustillantes', 18.00, 'ACCOMPAGNEMENT', 8
    UNION ALL SELECT 'Riz aux herbes', 'Riz parfumé aux herbes fraîches', 20.00, 'ACCOMPAGNEMENT', 8
    UNION ALL SELECT 'Fondant au chocolat', 'Gâteau au chocolat au cœur fondant', 35.00, 'DESSERT', 12
    UNION ALL SELECT 'Mousse au citron', 'Dessert frais et léger au citron', 28.00, 'DESSERT', 5
    UNION ALL SELECT 'Salade de fruits', 'Assortiment de fruits de saison', 30.00, 'DESSERT', 7
    UNION ALL SELECT 'Thé à la menthe', 'Thé vert et menthe fraîche', 15.00, 'BOISSON', 5
    UNION ALL SELECT 'Jus d’orange frais', 'Oranges pressées à la demande', 24.00, 'BOISSON', 5
    UNION ALL SELECT 'Citronnade maison', 'Citron, menthe et eau fraîche', 25.00, 'BOISSON', 5
    UNION ALL SELECT 'Café espresso', 'Café court', 14.00, 'BOISSON', 3
) AS d
JOIN categorie_produit c ON c.code_base = d.categorie
WHERE NOT EXISTS (SELECT 1 FROM produit p WHERE p.nom = d.nom);
