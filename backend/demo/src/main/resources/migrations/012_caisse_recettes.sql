-- Appliquer une seule fois sur la base existante (sans effacer les commandes).
-- MySQL 8 / MariaDB 10.4+, InnoDB. Les anciennes TERMINEE ne sont PAS encaissées rétroactivement.
CREATE TABLE IF NOT EXISTS caisse_journaliere (
    date_jour DATE PRIMARY KEY
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS encaissement (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    date_jour DATE NOT NULL,
    date_encaissement DATETIME(6) NOT NULL,
    caissier_id BIGINT NOT NULL,
    livreur_id BIGINT NULL,
    montant_recu DECIMAL(18,2) NOT NULL,
    CONSTRAINT fk_enc_caisse FOREIGN KEY (date_jour) REFERENCES caisse_journaliere(date_jour),
    CONSTRAINT fk_enc_caissier FOREIGN KEY (caissier_id) REFERENCES employe(id),
    CONSTRAINT fk_enc_livreur FOREIGN KEY (livreur_id) REFERENCES employe(id),
    CONSTRAINT ck_enc_montant CHECK (montant_recu >= 0),
    INDEX idx_enc_jour (date_jour, id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS encaissement_commande (
    commande_id BIGINT PRIMARY KEY,
    encaissement_id BIGINT NOT NULL,
    montant DECIMAL(12,2) NOT NULL,
    mode_consommation VARCHAR(15) NOT NULL,
    CONSTRAINT fk_ec_commande FOREIGN KEY (commande_id) REFERENCES commande(id),
    CONSTRAINT fk_ec_enc FOREIGN KEY (encaissement_id) REFERENCES encaissement(id),
    CONSTRAINT ck_ec_montant CHECK (montant >= 0),
    CONSTRAINT ck_ec_mode CHECK (mode_consommation IN ('SUR_PLACE','A_EMPORTER','LIVRAISON')),
    INDEX idx_ec_enc (encaissement_id)
) ENGINE=InnoDB;
