-- Migration 007 : recettes, plats spéciaux et remises individuelles.
-- Arrêter le serveur et sauvegarder la base avant l'import.
-- Ne modifie ni les produits existants, ni leurs images, ni les commandes.
USE restaurant_db;

-- Les tables existent déjà dans schemas.sql, sauf sur certaines installations partielles.
CREATE TABLE IF NOT EXISTS ingredient (
    id                       BIGINT AUTO_INCREMENT PRIMARY KEY,
    code                     VARCHAR(30)  NOT NULL UNIQUE,
    designation              VARCHAR(120) NOT NULL,
    unite_mesure             VARCHAR(10)  NOT NULL,         -- UniteMesure
    quantite_disponible      DOUBLE       NOT NULL DEFAULT 0, -- denormalise = somme des lots
    seuil_minimal            DOUBLE       NOT NULL DEFAULT 0,
    conditions_conservation  VARCHAR(255),
    CONSTRAINT ck_ingr_unite CHECK (unite_mesure IN
        ('KG','G','L','ML','UNITE','PORTION')),
    CONSTRAINT ck_ingr_qte CHECK (quantite_disponible >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS recette (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    produit_id    BIGINT NOT NULL UNIQUE,                   -- Produit 1 -> 0..1 Recette
    instructions  TEXT,
    CONSTRAINT fk_recette_produit FOREIGN KEY (produit_id) REFERENCES produit(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ligne_recette (
    id                    BIGINT AUTO_INCREMENT PRIMARY KEY,
    recette_id            BIGINT      NOT NULL,
    ingredient_id         BIGINT      NOT NULL,
    quantite_necessaire   DOUBLE      NOT NULL,
    unite                 VARCHAR(10) NOT NULL,             -- UniteMesure
    CONSTRAINT fk_lr_recette    FOREIGN KEY (recette_id)    REFERENCES recette(id) ON DELETE CASCADE,
    CONSTRAINT fk_lr_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredient(id),
    CONSTRAINT ck_lr_qte CHECK (quantite_necessaire > 0),
    CONSTRAINT ck_lr_unite CHECK (unite IN ('KG','G','L','ML','UNITE','PORTION')),
    UNIQUE KEY uk_lr_recette_ingredient (recette_id, ingredient_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS promotion (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    code                VARCHAR(30)  NOT NULL UNIQUE,
    libelle             VARCHAR(120) NOT NULL,
    pourcentage_remise  DOUBLE       NOT NULL,
    debut               DATETIME     NOT NULL,
    fin                 DATETIME     NULL, -- NULL : promotion sans expiration
    active              BOOLEAN      NOT NULL DEFAULT TRUE,
    CONSTRAINT ck_promo_pct CHECK (pourcentage_remise > 0 AND pourcentage_remise <= 100),
    CONSTRAINT ck_promo_dates CHECK (fin >= debut)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS produit_promotion (                             -- Produit 0..* <-> 0..* Promotion
    produit_id   BIGINT NOT NULL,
    promotion_id BIGINT NOT NULL,
    PRIMARY KEY (produit_id, promotion_id),
    CONSTRAINT fk_pp_produit   FOREIGN KEY (produit_id)   REFERENCES produit(id) ON DELETE CASCADE,
    CONSTRAINT fk_pp_promotion FOREIGN KEY (promotion_id) REFERENCES promotion(id) ON DELETE CASCADE
) ENGINE=InnoDB;


-- Les menus forfaitaires existants restent distincts des plats spéciaux individuels.
SET @special_ddl = IF(
    EXISTS(SELECT 1 FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'produit' AND COLUMN_NAME = 'est_special'),
    'SELECT 1',
    'ALTER TABLE produit ADD COLUMN est_special BOOLEAN NOT NULL DEFAULT FALSE'
);
PREPARE special_stmt FROM @special_ddl;
EXECUTE special_stmt;
DEALLOCATE PREPARE special_stmt;

-- Une remise individuelle reste active jusqu'à sa désactivation ou modification.
ALTER TABLE promotion MODIFY COLUMN fin DATETIME NULL;
