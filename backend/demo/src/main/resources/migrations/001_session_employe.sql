-- Migration NON destructive. Exécuter une fois sur la base Platelio existante.
-- Les dates de session sont en UTC, sans conversion de fuseau dans MySQL.
USE restaurant_db;

CREATE TABLE IF NOT EXISTS session_employe (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    employe_id        BIGINT NOT NULL,
    jti               CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    date_creation     DATETIME NOT NULL,
    date_expiration   DATETIME NOT NULL,
    date_revocation   DATETIME NULL,
    user_agent        VARCHAR(255) NULL,
    CONSTRAINT uk_session_jti UNIQUE (jti),
    CONSTRAINT fk_session_employe FOREIGN KEY (employe_id)
        REFERENCES employe(id) ON DELETE CASCADE,
    CONSTRAINT ck_session_dates CHECK (date_expiration > date_creation),
    INDEX idx_session_employe_active (employe_id, date_revocation, date_expiration),
    INDEX idx_session_expiration (date_expiration)
) ENGINE=InnoDB;
