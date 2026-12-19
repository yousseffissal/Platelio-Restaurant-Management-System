-- Migration additive sur la table produit existante.
-- Compatible avec une base déjà migrée (MySQL / MariaDB).
USE restaurant_db;

SET @catalogue_ddl = IF(
    EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'produit'
          AND COLUMN_NAME = 'image_url'
    ),
    'SELECT 1',
    'ALTER TABLE produit ADD COLUMN image_url VARCHAR(500) NULL'
);
PREPARE catalogue_stmt FROM @catalogue_ddl;
EXECUTE catalogue_stmt;
DEALLOCATE PREPARE catalogue_stmt;
