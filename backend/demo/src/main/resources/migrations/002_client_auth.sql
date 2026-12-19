-- Migration NON destructive : à importer sur la base existante.
-- Aucune fiche client ni session employé existante n'est modifiée.
USE restaurant_db;

CREATE TABLE IF NOT EXISTS compte_client (
    id                 BIGINT PRIMARY KEY,
    email_connexion    VARCHAR(120) NOT NULL UNIQUE,
    mot_de_passe_hash  VARCHAR(255) NOT NULL,
    actif              BOOLEAN NOT NULL DEFAULT TRUE,
    date_creation      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_compte_client FOREIGN KEY (id)
        REFERENCES client(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dates de session stockées en UTC.
CREATE TABLE IF NOT EXISTS session_client (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    client_id         BIGINT NOT NULL,
    jti               CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    date_creation     DATETIME NOT NULL,
    date_expiration   DATETIME NOT NULL,
    date_revocation   DATETIME NULL,
    CONSTRAINT uk_session_client_jti UNIQUE (jti),
    CONSTRAINT fk_session_compte_client FOREIGN KEY (client_id)
        REFERENCES compte_client(id) ON DELETE CASCADE,
    CONSTRAINT ck_session_client_dates CHECK (date_expiration > date_creation),
    INDEX idx_session_client_active (client_id, date_revocation, date_expiration),
    INDEX idx_session_client_expiration (date_expiration)
) ENGINE=InnoDB;
