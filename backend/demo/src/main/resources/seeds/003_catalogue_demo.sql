-- ============================================================================
-- PLATELIO - Catalogue de démonstration partagé
-- MySQL 8 / MariaDB 10.4 (XAMPP). Importer après schemas.sql ou migrations 003/004.
-- 6 catégories de base et 20 produits, avec leurs vrais chemins d'images.
-- Ne supprime aucun produit, ne modifie aucune autre table métier.
-- Les produits de ce jeu de démonstration sont rapprochés par nom :
--   existants -> description, prix, catégorie, disponibilité, délai et image synchronisés;
--   absents   -> insérés, sans imposer les IDs de la base d'origine.
-- En cas de plusieurs produits portant le même nom de démo, annulation complète.
-- Les autres produits et les IDs existants sont conservés.
-- Importer lorsque le backend est arrêté. Sauvegarder la base avant l'import.
-- ============================================================================
SET NAMES utf8mb4;
USE restaurant_db;

DROP PROCEDURE IF EXISTS platelio_seed_catalogue;
DELIMITER $$

CREATE PROCEDURE platelio_seed_catalogue()
BEGIN
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        DROP TEMPORARY TABLE IF EXISTS tmp_platelio_catalogue;
        RESIGNAL;
    END;

    DROP TEMPORARY TABLE IF EXISTS tmp_platelio_catalogue;
    CREATE TEMPORARY TABLE tmp_platelio_catalogue (
        nom VARCHAR(120) NOT NULL PRIMARY KEY,
        description TEXT NOT NULL,
        prix_unitaire DECIMAL(10,2) NOT NULL,
        categorie VARCHAR(20) NOT NULL,
        disponible_manuellement BOOLEAN NOT NULL,
        temps_preparation_estime_min INT NOT NULL,
        image_url VARCHAR(500) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    START TRANSACTION;

    -- 1. Créer uniquement les catégories de base absentes.
    -- code_base est stable, contrairement à id (qui varie selon la base).
    INSERT INTO categorie_produit (nom, `type`, actif, code_base)
    SELECT d.nom, d.`type`, TRUE, d.`type`
    FROM (
        SELECT 'Entrées' AS nom, 'ENTREE' AS `type`
        UNION ALL SELECT 'Plats', 'PLAT'
        UNION ALL SELECT 'Desserts', 'DESSERT'
        UNION ALL SELECT 'Boissons', 'BOISSON'
        UNION ALL SELECT 'Accompagnements', 'ACCOMPAGNEMENT'
        UNION ALL SELECT 'Autres', 'AUTRE'
    ) d
    WHERE NOT EXISTS (
        SELECT 1 FROM categorie_produit c WHERE c.code_base = d.`type`
    );

    -- 2. Données du catalogue exporté le 23/12/2026.
    -- Les fichiers image doivent être présents dans backend/uploads/produits/.
    INSERT INTO tmp_platelio_catalogue
        (nom, description, prix_unitaire, categorie, disponible_manuellement,
         temps_preparation_estime_min, image_url)
    VALUES
        ('Salade marocaine', 'Une salade traditionnelle marocaine composée de tomates fraîches, de concombre croquant, d’oignons et de persil. Un mélange léger et rafraîchissant, idéal pour commencer votre repas.', 20.00, 'ENTREE', 1, 8, '/uploads/produits/c89c0772-f4b3-46f1-8458-468d38943968.png'),
        ('Harira', 'Soupe marocaine traditionnelle préparée avec des lentilles, des pois chiches et une sélection d’épices parfumées. Une recette chaleureuse et généreuse aux saveurs authentiques du Maroc.', 18.00, 'ENTREE', 1, 10, '/uploads/produits/c6da4d07-e4cc-4637-a135-fc61b7093e62.png'),
        ('Briouates au fromage', 'De délicieuses feuilles de brick dorées et croustillantes, garnies de fromage fondant. Une entrée gourmande qui associe une texture légère et croquante à un cœur généreux et crémeux.', 25.00, 'ENTREE', 1, 12, '/uploads/produits/afda2d9a-1c91-4849-81be-e73ee3f43723.png'),
        ('Salade César', 'Une salade généreuse composée de poulet grillé, de feuilles de salade croquantes, de croûtons dorés et de parmesan. Un équilibre savoureux entre fraîcheur et gourmandise.', 39.00, 'ENTREE', 1, 12, '/uploads/produits/00ed891d-cb4d-44e8-8dd1-25ee57547935.png'),
        ('Tajine poulet citron', 'Un tajine traditionnel de poulet mijoté lentement avec des olives et du citron confit. La cuisson révèle une viande tendre, une sauce parfumée et les saveurs caractéristiques de la cuisine marocaine.', 59.00, 'PLAT', 1, 35, '/uploads/produits/5d3f052a-0c9c-41c0-be91-da9c418254a6.png'),
        ('Tajine kefta', 'De savoureuses boulettes de bœuf mijotées dans une sauce tomate parfumée, accompagnées d’un œuf. Un plat marocain généreux qui offre un mélange harmonieux de textures et de saveurs.', 55.00, 'PLAT', 1, 30, '/uploads/produits/2405bf47-13a2-4589-bce0-ff0d77673b5b.png'),
        ('Couscous aux légumes', 'Une semoule légère accompagnée de légumes de saison et d’un bouillon savoureux. Un grand classique de la cuisine marocaine, apprécié pour ses couleurs, sa générosité et ses arômes.', 45.00, 'PLAT', 1, 30, '/uploads/produits/e3fd1d6b-a17f-4bc2-8e6c-d120d33a9140.png'),
        ('Poulet grillé', 'Un poulet mariné dans un mélange d’épices parfumées, puis grillé pour obtenir une texture tendre et une belle coloration dorée. Accompagné de légumes pour un repas équilibré et savoureux.', 55.00, 'PLAT', 1, 25, '/uploads/produits/035c0993-8b50-4a8e-a569-12e2fd5566d1.png'),
        ('Burger maison', 'Un burger généreux composé de bœuf grillé, de fromage fondant, de salade fraîche et de notre sauce maison. Une association gourmande de saveurs et de textures à savourer à chaque bouchée.', 42.00, 'PLAT', 1, 18, '/uploads/produits/e77754fe-64e4-4a3b-bf4a-2f5816eb8940.png'),
        ('Pizza Margherita', 'Une pizza classique garnie de sauce tomate, de mozzarella fondante et de basilic parfumé. Une recette italienne simple et savoureuse qui met en valeur le goût de chaque ingrédient.', 39.00, 'PLAT', 1, 18, '/uploads/produits/279b5e9a-c59e-4e71-aab2-21e5bd6a9fa5.png'),
        ('Pâtes au poulet', 'Des pâtes accompagnées de morceaux de poulet tendre et d’une sauce onctueuse et crémeuse. Un plat réconfortant et généreux, idéal pour les amateurs de saveurs douces.', 45.00, 'PLAT', 1, 18, '/uploads/produits/950769c2-f64a-45a8-81e9-71de0a2a7a95.png'),
        ('Frites maison', 'Des pommes de terre soigneusement découpées et cuites jusqu’à obtenir une belle couleur dorée. Croustillantes à l’extérieur et moelleuses à l’intérieur, elles accompagnent parfaitement vos plats.', 12.00, 'ACCOMPAGNEMENT', 1, 8, '/uploads/produits/53338f8f-ef6f-4366-8d28-e3b84efad519.png'),
        ('Riz aux herbes', 'Un riz léger et délicatement parfumé aux herbes fraîches. Sa texture agréable et ses arômes subtils en font un excellent accompagnement pour les viandes et les plats en sauce.', 15.00, 'ACCOMPAGNEMENT', 1, 8, '/uploads/produits/599881e2-8eae-4448-bce5-2f76550882ef.png'),
        ('Fondant au chocolat', 'Un gâteau au chocolat à la texture délicatement cuite, révélant un cœur tendre et fondant. Un dessert intensément gourmand pour terminer votre repas sur une note chocolatée.', 25.00, 'DESSERT', 1, 12, '/uploads/produits/e2ad84c8-fb70-4f10-8e53-fc261e38bda1.png'),
        ('Mousse au citron', 'Une mousse légère et aérienne au citron, associant une texture douce à une agréable fraîcheur acidulée. Un dessert rafraîchissant particulièrement apprécié après un repas généreux.', 20.00, 'DESSERT', 1, 5, '/uploads/produits/7ad54500-79b0-4c35-b74d-884500ae3b65.png'),
        ('Salade de fruits', 'Un assortiment coloré de fruits de saison soigneusement découpés. Une combinaison de textures et de saveurs naturellement sucrées, idéale pour terminer votre repas avec légèreté.', 22.00, 'DESSERT', 1, 7, '/uploads/produits/252584f6-271f-41f8-b4d6-cf2fd723ae4d.png'),
        ('Thé à la menthe', 'Un thé vert traditionnel marocain préparé avec de la menthe fraîche et parfumée. Une boisson chaleureuse aux arômes délicats, parfaite pour accompagner un dessert ou une pause gourmande.', 10.00, 'BOISSON', 1, 5, '/uploads/produits/59b6f27d-2810-4c4d-9734-14b13fb8d3cf.png'),
        ('Jus d’orange frais', 'Un jus préparé à partir d’oranges pressées à la demande, offrant une saveur fruitée et naturellement rafraîchissante. Une boisson idéale pour accompagner vos plats.', 18.00, 'BOISSON', 1, 5, '/uploads/produits/c6370cc5-76f8-47bd-aa31-ecec7c7705b7.png'),
        ('Citronnade maison', 'Une citronnade rafraîchissante préparée avec du citron, de la menthe et de l’eau fraîche. Un équilibre agréable entre fraîcheur et acidité, idéal pendant les journées ensoleillées.', 18.00, 'BOISSON', 1, 5, '/uploads/produits/70648840-e2e1-4bf1-b66a-e9d31bf4c299.png'),
        ('Café espresso', 'Un café court et intense, apprécié pour ses arômes riches et son goût prononcé. Le choix idéal pour une pause café ou pour terminer votre repas.', 9.00, 'BOISSON', 1, 3, '/uploads/produits/6a6ee2d6-82b6-4419-a4ad-3fa6f243332d.png');

    -- 3. Éviter une mise à jour ambiguë si un nom n'est pas unique.
    IF EXISTS (
        SELECT p.nom
        FROM produit p
        JOIN tmp_platelio_catalogue d ON p.nom = d.nom
        GROUP BY p.nom
        HAVING COUNT(*) > 1
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Catalogue: nom de produit en double. Corriger les doublons avant import.';
    END IF;

    IF (SELECT COUNT(*) FROM categorie_produit
        WHERE code_base IN ('ENTREE','PLAT','DESSERT','BOISSON','ACCOMPAGNEMENT','AUTRE')) <> 6 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Catalogue: categories de base incompletes.';
    END IF;

    -- 4. Mettre à jour les produits de démo déjà présents, sans modifier leur ID.
    UPDATE produit p
    JOIN tmp_platelio_catalogue d ON p.nom = d.nom
    JOIN categorie_produit c ON c.code_base = d.categorie AND c.`type` = d.categorie
    SET p.description = d.description,
        p.prix_unitaire = d.prix_unitaire,
        p.categorie = d.categorie,
        p.categorie_id = c.id,
        p.disponible_manuellement = d.disponible_manuellement,
        p.temps_preparation_estime_min = d.temps_preparation_estime_min,
        p.image_url = d.image_url;

    -- 5. Insérer les produits manquants. L'ID est généré localement.
    INSERT INTO produit
        (nom, description, prix_unitaire, categorie, categorie_id,
         disponible_manuellement, temps_preparation_estime_min, image_url)
    SELECT d.nom, d.description, d.prix_unitaire, d.categorie, c.id,
           d.disponible_manuellement, d.temps_preparation_estime_min, d.image_url
    FROM tmp_platelio_catalogue d
    JOIN categorie_produit c ON c.code_base = d.categorie AND c.`type` = d.categorie
    WHERE NOT EXISTS (SELECT 1 FROM produit p WHERE p.nom = d.nom);

    -- 6. Contrôle du nombre de produits et des chemins avant validation.
    IF (SELECT COUNT(*)
        FROM produit p
        JOIN tmp_platelio_catalogue d ON p.nom = d.nom
        JOIN categorie_produit c ON c.id = p.categorie_id AND c.code_base = d.categorie
        WHERE p.image_url = d.image_url) <> 20 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Catalogue: les 20 produits attendus ne sont pas tous synchronises.';
    END IF;

    COMMIT;

    SELECT p.id, p.nom, c.nom AS categorie, p.prix_unitaire,
           p.temps_preparation_estime_min, p.image_url
    FROM produit p
    JOIN tmp_platelio_catalogue d ON p.nom = d.nom
    JOIN categorie_produit c ON c.id = p.categorie_id
    ORDER BY c.id, p.id;
    DROP TEMPORARY TABLE tmp_platelio_catalogue;
END$$

DELIMITER ;
CALL platelio_seed_catalogue();
DROP PROCEDURE IF EXISTS platelio_seed_catalogue;
