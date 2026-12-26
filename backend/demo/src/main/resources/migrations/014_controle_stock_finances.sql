-- Migration non destructive, à exécuter une seule fois après 013.
USE restaurant_db;

-- Prix en DH par unité native (G, ML, KG...), précision suffisante pour les petits prix.
ALTER TABLE lot_ingredient MODIFY prix_unitaire_achat DECIMAL(16,6) NULL;
ALTER TABLE ligne_commande_fournisseur MODIFY prix_unitaire_achat DECIMAL(16,6) NOT NULL;

-- Figer le prix de chaque sortie, sans modifier les quantités ni les commandes.
ALTER TABLE mouvement_stock
    ADD COLUMN prix_unitaire_snapshot DECIMAL(18,6) NULL,
    ADD COLUMN ligne_commande_id BIGINT NULL,
    ADD COLUMN categorie_perte VARCHAR(32) NULL,
    ADD INDEX idx_ms_ligne_stock (ligne_commande_id),
    ADD INDEX idx_ms_type_date (type,date_mouvement);

-- Le prix historique n'est connu que lorsque le lot possède un prix enregistré.
-- Les lots d'ajustement ne sont pas des achats valorisés.
UPDATE mouvement_stock m
JOIN lot_ingredient l ON l.id = m.lot_id
SET m.prix_unitaire_snapshot = CASE WHEN (l.numero_lot LIKE 'AJUST-%' AND l.prix_unitaire_achat=0) OR l.prix_unitaire_achat < 0 THEN NULL ELSE l.prix_unitaire_achat END;

UPDATE mouvement_stock
SET categorie_perte = CASE
    WHEN type = 'SORTIE_PEREMPTION' THEN 'PEREMPTION'
    WHEN type = 'SORTIE_PERTE' THEN 'AUTRE'
    WHEN type = 'AJUSTEMENT' AND quantite < 0 THEN 'ECART_INVENTAIRE'
    ELSE NULL END;

-- Les anciennes sorties de ligne ont un motif exact "Ligne <id>".
UPDATE mouvement_stock m JOIN ligne_commande lc
ON lc.id = CASE WHEN m.motif REGEXP '^Ligne [0-9]{1,18}$' THEN CAST(SUBSTRING(m.motif,7) AS UNSIGNED) ELSE NULL END
AND lc.commande_id = m.commande_id
SET m.ligne_commande_id = lc.id
WHERE m.type = 'SORTIE_CONSOMMATION' AND m.motif REGEXP '^Ligne [0-9]+$';

CREATE TABLE IF NOT EXISTS controle_stock_journalier (
    date_controle DATE PRIMARY KEY,
    confirme_le DATETIME NOT NULL,
    employe_id BIGINT NOT NULL,
    observation VARCHAR(500),
    CONSTRAINT fk_controle_stock_employe FOREIGN KEY (employe_id) REFERENCES employe(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS charge_exploitation (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    reference CHAR(36) NOT NULL UNIQUE,
    date_charge DATE NOT NULL,
    categorie VARCHAR(32) NOT NULL,
    libelle VARCHAR(255) NOT NULL,
    montant DECIMAL(14,2) NOT NULL,
    employe_id BIGINT NOT NULL,
    enregistre_le DATETIME NOT NULL,
    annule_le DATETIME NULL,
    annule_par BIGINT NULL,
    motif_annulation VARCHAR(255) NULL,
    CONSTRAINT ck_charge_montant CHECK (montant > 0),
    CONSTRAINT fk_charge_employe FOREIGN KEY (employe_id) REFERENCES employe(id),
    CONSTRAINT fk_charge_annule FOREIGN KEY (annule_par) REFERENCES employe(id),
    INDEX idx_charge_date (date_charge)
) ENGINE=InnoDB;
