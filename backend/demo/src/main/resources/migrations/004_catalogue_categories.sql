-- Migration additive : catégories dynamiques au-dessus des types de cuisine.
-- Arrêter le backend et sauvegarder avant l'exécution. Aucun DROP/DELETE.
USE restaurant_db;

CREATE TABLE IF NOT EXISTS categorie_produit (
    id        BIGINT AUTO_INCREMENT PRIMARY KEY,
    nom       VARCHAR(80) NOT NULL UNIQUE,
    `type`    VARCHAR(20) NOT NULL,
    actif     BOOLEAN NOT NULL DEFAULT TRUE,
    code_base VARCHAR(20) NULL UNIQUE,
    CONSTRAINT ck_categorie_type CHECK (`type` IN
        ('ENTREE','PLAT','DESSERT','BOISSON','ACCOMPAGNEMENT','AUTRE')),
    CONSTRAINT ck_categorie_base CHECK (code_base IS NULL OR code_base = `type`),
    UNIQUE KEY uk_categorie_id_type (id, `type`)
) ENGINE=InnoDB;

-- Une catégorie de base par ancien type. Le code stable est indépendant du nom affiché.
INSERT INTO categorie_produit (nom, `type`, code_base)
SELECT d.nom, d.type, d.type
FROM (
    SELECT 'Entrées' AS nom, 'ENTREE' AS `type`
    UNION ALL SELECT 'Plats', 'PLAT'
    UNION ALL SELECT 'Desserts', 'DESSERT'
    UNION ALL SELECT 'Boissons', 'BOISSON'
    UNION ALL SELECT 'Accompagnements', 'ACCOMPAGNEMENT'
    UNION ALL SELECT 'Autres', 'AUTRE'
) AS d
WHERE NOT EXISTS (SELECT 1 FROM categorie_produit c WHERE c.code_base = d.type);

-- Ajout conditionnel compatible MySQL/MariaDB.
SET @categorie_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'produit'
             AND COLUMN_NAME = 'categorie_id'),
    'SELECT 1',
    'ALTER TABLE produit ADD COLUMN categorie_id BIGINT NULL'
);
PREPARE categorie_stmt FROM @categorie_ddl;
EXECUTE categorie_stmt;
DEALLOCATE PREPARE categorie_stmt;

-- Les anciens produits gardent leurs IDs, prix et type, et reçoivent une catégorie.
UPDATE produit p JOIN categorie_produit c ON c.code_base = p.categorie
SET p.categorie_id = c.id
WHERE p.categorie_id IS NULL;

-- Toutes les lignes doivent ensuite être rattachées à une catégorie valide.
SET @categorie_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'produit'
             AND COLUMN_NAME = 'categorie_id' AND IS_NULLABLE = 'YES'),
    'ALTER TABLE produit MODIFY COLUMN categorie_id BIGINT NOT NULL',
    'SELECT 1'
);
PREPARE categorie_stmt FROM @categorie_ddl;
EXECUTE categorie_stmt;
DEALLOCATE PREPARE categorie_stmt;

-- La FK composite garantit que le type historique du produit correspond à
-- celui de sa catégorie dynamique : conserve le contrat des autres modules.
SET @categorie_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.REFERENTIAL_CONSTRAINTS
           WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'produit'
             AND CONSTRAINT_NAME = 'fk_produit_categorie_dynamique'),
    'SELECT 1',
    'ALTER TABLE produit ADD CONSTRAINT fk_produit_categorie_dynamique FOREIGN KEY (categorie_id, categorie) REFERENCES categorie_produit(id, `type`)'
);
PREPARE categorie_stmt FROM @categorie_ddl;
EXECUTE categorie_stmt;
DEALLOCATE PREPARE categorie_stmt;
