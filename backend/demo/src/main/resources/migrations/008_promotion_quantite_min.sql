-- Migration 008 : remise à partir d'une quantité minimale du même produit.
-- Sauvegarder la base et arrêter le backend avant l'import.
-- Les anciennes promotions restent valables à partir d'une unité.
USE restaurant_db;

SET @promo_qte_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'promotion' AND COLUMN_NAME = 'quantite_min'),
    'SELECT 1',
    'ALTER TABLE promotion ADD COLUMN quantite_min INT NOT NULL DEFAULT 1,
        ADD CONSTRAINT ck_promo_quantite_min CHECK (quantite_min BETWEEN 1 AND 99)'
);
PREPARE promo_qte_stmt FROM @promo_qte_ddl;
EXECUTE promo_qte_stmt;
DEALLOCATE PREPARE promo_qte_stmt;
