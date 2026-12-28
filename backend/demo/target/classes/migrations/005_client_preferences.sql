-- Migration additive : favoris et évaluations des clients connectés.
-- Importer après 002_client_auth.sql et 004_catalogue_categories.sql.
-- Aucun produit, compte, image ou donnée existante n'est modifié.
USE restaurant_db;

CREATE TABLE IF NOT EXISTS favori_client (
    client_id    BIGINT NOT NULL,
    produit_id   BIGINT NOT NULL,
    date_ajout   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (client_id, produit_id),
    CONSTRAINT fk_favori_compte FOREIGN KEY (client_id)
        REFERENCES compte_client(id) ON DELETE CASCADE,
    CONSTRAINT fk_favori_produit FOREIGN KEY (produit_id)
        REFERENCES produit(id) ON DELETE CASCADE,
    INDEX idx_favori_produit (produit_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS evaluation_produit (
    client_id         BIGINT NOT NULL,
    produit_id        BIGINT NOT NULL,
    note              TINYINT UNSIGNED NOT NULL,
    date_creation     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_modification DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (client_id, produit_id),
    CONSTRAINT ck_evaluation_note CHECK (note BETWEEN 1 AND 5),
    CONSTRAINT fk_evaluation_compte FOREIGN KEY (client_id)
        REFERENCES compte_client(id) ON DELETE CASCADE,
    CONSTRAINT fk_evaluation_produit FOREIGN KEY (produit_id)
        REFERENCES produit(id) ON DELETE CASCADE,
    INDEX idx_evaluation_produit (produit_id)
) ENGINE=InnoDB;
