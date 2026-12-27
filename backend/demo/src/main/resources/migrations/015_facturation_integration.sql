-- Migration 015 : intégration facturation / caisse (additive et non destructive).
-- Compatible MySQL 8.0.16+ / MariaDB 10.4+ (InnoDB).
-- Sauvegarder la base et arrêter le backend avant l'import.
USE restaurant_db;

-- 1. Ajout du mode de paiement sur les reçus de caisse (nullable pour l'historique).
SET @enc_mode_ddl = IF(
    EXISTS(
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'encaissement'
          AND COLUMN_NAME = 'mode_paiement'
    ),
    'SELECT 1',
    'ALTER TABLE encaissement
        ADD COLUMN mode_paiement VARCHAR(20) NULL,
        ADD CONSTRAINT ck_enc_mode_paiement CHECK (
            mode_paiement IS NULL OR mode_paiement IN
            (''ESPECES'',''CARTE_BANCAIRE'',''MOBILE'',''VIREMENT'',''TICKET_RESTAURANT'')
        )'
);
PREPARE enc_mode_stmt FROM @enc_mode_ddl;
EXECUTE enc_mode_stmt;
DEALLOCATE PREPARE enc_mode_stmt;

-- 2. Index de pagination et filtrage pour la liste des factures.
SET @fact_idx_statut_ddl = IF(
    EXISTS(
        SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'facture'
          AND INDEX_NAME = 'idx_fact_statut_date'
    ),
    'SELECT 1',
    'ALTER TABLE facture ADD INDEX idx_fact_statut_date (statut, date_emission)'
);
PREPARE fact_idx_statut_stmt FROM @fact_idx_statut_ddl;
EXECUTE fact_idx_statut_stmt;
DEALLOCATE PREPARE fact_idx_statut_stmt;

SET @fact_idx_date_ddl = IF(
    EXISTS(
        SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'facture'
          AND INDEX_NAME = 'idx_fact_date'
    ),
    'SELECT 1',
    'ALTER TABLE facture ADD INDEX idx_fact_date (date_emission)'
);
PREPARE fact_idx_date_stmt FROM @fact_idx_date_ddl;
EXECUTE fact_idx_date_stmt;
DEALLOCATE PREPARE fact_idx_date_stmt;

-- 3. Index de lecture de l'historique des paiements par facture.
SET @pai_idx_facture_ddl = IF(
    EXISTS(
        SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'paiement'
          AND INDEX_NAME = 'idx_pai_facture_date'
    ),
    'SELECT 1',
    'ALTER TABLE paiement ADD INDEX idx_pai_facture_date (facture_id, date_paiement)'
);
PREPARE pai_idx_facture_stmt FROM @pai_idx_facture_ddl;
EXECUTE pai_idx_facture_stmt;
DEALLOCATE PREPARE pai_idx_facture_stmt;
