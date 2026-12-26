USE restaurant_db;

SET NAMES utf8mb4;

DROP PROCEDURE IF EXISTS seed_analytics;

DELIMITER $$

CREATE PROCEDURE seed_analytics()
BEGIN

    DECLARE v_day INT DEFAULT 0;
    DECLARE v_index INT DEFAULT 0;
    DECLARE v_count INT;
    DECLARE v_date DATETIME;

    DECLARE v_order BIGINT;
    DECLARE v_product BIGINT;
    DECLARE v_cashier BIGINT;
    DECLARE v_waiter BIGINT;
    DECLARE v_cook BIGINT;
    DECLARE v_driver BIGINT;
    DECLARE v_employee BIGINT;
    DECLARE v_encaissement BIGINT;

    DECLARE v_price DECIMAL(10,2);
    DECLARE v_total DECIMAL(12,2);
    DECLARE v_fee DECIMAL(10,2);
    DECLARE v_qty INT;

    DECLARE v_mode VARCHAR(15);
    DECLARE v_status VARCHAR(20);
    DECLARE v_reference VARCHAR(30);
    DECLARE v_category VARCHAR(20);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    -- ========================================
    -- 1. RECUPERATION DES EMPLOYES
    -- ========================================

    SELECT MIN(id) INTO v_cashier
    FROM employe
    WHERE role = 'CAISSIER' AND actif = 1;

    SELECT MIN(id) INTO v_waiter
    FROM employe
    WHERE role = 'SERVEUR' AND actif = 1;

    SELECT MIN(id) INTO v_cook
    FROM employe
    WHERE role = 'CUISINIER' AND actif = 1;

    SELECT MIN(id) INTO v_driver
    FROM employe
    WHERE role = 'LIVREUR' AND actif = 1;

    IF v_cashier IS NULL
        OR v_waiter IS NULL
        OR v_cook IS NULL
        OR v_driver IS NULL
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT =
            'Creer les employes necessaires avant le seed.';
    END IF;

    -- ========================================
    -- 2. VERIFICATION DES DONNEES
    -- ========================================

    IF NOT EXISTS (SELECT 1 FROM produit) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Catalogue vide.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM commande
        WHERE numero_unique LIKE 'DEMO-ANA-%'
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT =
            'Seed analytics deja importe.';
    END IF;

    START TRANSACTION;

    -- ========================================
    -- 3. GENERATION SUR 30 JOURS
    -- ========================================

    WHILE v_day < 30 DO

        SET v_count = 15 + FLOOR(RAND() * 30);
        SET v_index = 0;

        WHILE v_index < v_count DO

            SET v_date = TIMESTAMP(
                DATE_SUB(
                    CURDATE(),
                    INTERVAL v_day DAY
                ),
                '09:00:00'
            );

            SET v_date = DATE_ADD(
                v_date,
                INTERVAL FLOOR(RAND() * 720) MINUTE
            );

            SET v_date = LEAST(
                v_date,
                DATE_SUB(NOW(), INTERVAL 90 MINUTE)
            );

            -- Mode de consommation

            SET v_mode = ELT(
                1 + FLOOR(RAND() * 3),
                'SUR_PLACE',
                'A_EMPORTER',
                'LIVRAISON'
            );

            -- Environ 7 % de commandes annulees

            SET v_status = IF(
                RAND() < 0.07,
                'ANNULEE',
                'TERMINEE'
            );

            SET v_employee = IF(
                v_mode = 'SUR_PLACE',
                v_waiter,
                v_cashier
            );

            SET v_fee = IF(
                v_mode = 'LIVRAISON',
                15.00,
                0.00
            );

            SET v_reference = CONCAT(
                'DEMO-ANA-',
                LPAD(v_day, 2, '0'),
                '-',
                LPAD(v_index, 3, '0')
            );

            -- ========================================
            -- 4. CREATION DE LA COMMANDE
            -- ========================================

            INSERT INTO commande (
                numero_unique,
                date_creation,
                mode_consommation,
                statut,
                frais_livraison,
                montant_total,
                estimation_preparation_min,
                employe_id
            )
            VALUES (
                v_reference,
                v_date,
                v_mode,
                v_status,
                v_fee,
                0,
                20,
                v_employee
            );

            SET v_order = LAST_INSERT_ID();

            -- ========================================
            -- 5. PRODUIT PRINCIPAL
            -- ========================================

            SELECT
                id,
                prix_unitaire,
                categorie
            INTO
                v_product,
                v_price,
                v_category
            FROM produit
            ORDER BY RAND()
            LIMIT 1;

            SET v_qty = 1 + FLOOR(RAND() * 3);

            INSERT INTO ligne_commande (
                commande_id,
                produit_id,
                quantite,
                prix_unitaire_applique,
                statut_preparation,
                debut_preparation,
                fin_preparation
            )
            VALUES (
                v_order,
                v_product,
                v_qty,
                v_price,

                IF(
                    v_status = 'ANNULEE',
                    'ANNULEE',
                    'PRETE'
                ),

                IF(
                    v_status = 'ANNULEE',
                    NULL,
                    DATE_ADD(
                        v_date,
                        INTERVAL 3 MINUTE
                    )
                ),

                IF(
                    v_status = 'ANNULEE',
                    NULL,
                    DATE_ADD(
                        v_date,
                        INTERVAL (
                            10 + FLOOR(RAND() * 25)
                        ) MINUTE
                    )
                )
            );

            -- ========================================
            -- 6. DEUXIEME PRODUIT
            -- ========================================

            SELECT
                id,
                prix_unitaire
            INTO
                v_product,
                v_price
            FROM produit
            ORDER BY RAND()
            LIMIT 1;

            INSERT INTO ligne_commande (
                commande_id,
                produit_id,
                quantite,
                prix_unitaire_applique,
                statut_preparation,
                debut_preparation,
                fin_preparation
            )
            VALUES (
                v_order,
                v_product,
                1,
                v_price,

                IF(
                    v_status = 'ANNULEE',
                    'ANNULEE',
                    'PRETE'
                ),

                IF(
                    v_status = 'ANNULEE',
                    NULL,
                    DATE_ADD(
                        v_date,
                        INTERVAL 4 MINUTE
                    )
                ),

                IF(
                    v_status = 'ANNULEE',
                    NULL,
                    DATE_ADD(
                        v_date,
                        INTERVAL 18 MINUTE
                    )
                )
            );

            -- ========================================
            -- 7. CALCUL DU MONTANT TOTAL
            -- ========================================

            SELECT
                SUM(
                    quantite * prix_unitaire_applique
                ) + v_fee
            INTO v_total
            FROM ligne_commande
            WHERE commande_id = v_order;

            UPDATE commande
            SET montant_total = v_total
            WHERE id = v_order;

            -- ========================================
            -- 8. GENERATION DES LIVRAISONS
            -- ========================================

            IF v_mode = 'LIVRAISON'
                AND v_status = 'TERMINEE'
            THEN

                INSERT INTO livraison (
                    commande_id,
                    employe_id,
                    adresse_livraison,
                    telephone_contact,
                    statut,
                    heure_recuperation,
                    heure_depart,
                    heure_remise
                )
                VALUES (
                    v_order,
                    v_driver,
                    'Adresse de demonstration - Settat',
                    '0600000000',
                    'LIVREE',

                    DATE_ADD(
                        v_date,
                        INTERVAL 35 MINUTE
                    ),

                    DATE_ADD(
                        v_date,
                        INTERVAL 38 MINUTE
                    ),

                    DATE_ADD(
                        v_date,
                        INTERVAL (
                            45 + FLOOR(RAND() * 20)
                        ) MINUTE
                    )
                );

            END IF;

            -- ========================================
            -- 9. CAISSE ET ENCAISSEMENTS
            -- ========================================

            IF v_status = 'TERMINEE' THEN

                INSERT IGNORE INTO caisse_journaliere (
                    date_jour
                )
                VALUES (
                    DATE(v_date)
                );

                INSERT INTO encaissement (
                    date_jour,
                    date_encaissement,
                    caissier_id,
                    livreur_id,
                    montant_recu
                )
                VALUES (
                    DATE(v_date),

                    DATE_ADD(
                        v_date,
                        INTERVAL 75 MINUTE
                    ),

                    v_cashier,

                    IF(
                        v_mode = 'LIVRAISON',
                        v_driver,
                        NULL
                    ),

                    v_total
                );

                SET v_encaissement = LAST_INSERT_ID();

                INSERT INTO encaissement_commande (
                    commande_id,
                    encaissement_id,
                    montant,
                    mode_consommation
                )
                VALUES (
                    v_order,
                    v_encaissement,
                    v_total,
                    v_mode
                );

            END IF;

            -- ========================================
            -- 10. INCIDENTS CUISINE
            -- ========================================

            IF RAND() < 0.06 THEN

                INSERT INTO incident_cuisine (
                    commande_id,
                    employe_id,
                    date_signalement,
                    type,
                    description,
                    resolu
                )
                VALUES (
                    v_order,
                    v_cook,

                    DATE_ADD(
                        v_date,
                        INTERVAL 8 MINUTE
                    ),

                    ELT(
                        1 + FLOOR(RAND() * 5),
                        'INGREDIENT_MANQUANT',
                        'ERREUR_PREPARATION',
                        'PANNE_MATERIEL',
                        'RETARD',
                        'AUTRE'
                    ),

                    'Incident de demonstration',

                    IF(RAND() < 0.8, 1, 0)
                );

            END IF;

            SET v_index = v_index + 1;

        END WHILE;

        SET v_day = v_day + 1;

    END WHILE;

    COMMIT;

END$$

DELIMITER ;

-- ========================================
-- 11. EXECUTION DU SEED
-- ========================================

CALL seed_analytics();

DROP PROCEDURE IF EXISTS seed_analytics;

-- ========================================
-- 12. VERIFICATION DES RESULTATS
-- ========================================

SELECT
    COUNT(*) AS nombre_commandes,
    SUM(statut = 'TERMINEE') AS commandes_terminees,
    SUM(statut = 'ANNULEE') AS commandes_annulees
FROM commande
WHERE numero_unique LIKE 'DEMO-ANA-%';

SELECT
    DATE(date_creation) AS jour,
    COUNT(*) AS nombre_commandes,
    SUM(montant_total) AS montant_commandes
FROM commande
WHERE numero_unique LIKE 'DEMO-ANA-%'
GROUP BY DATE(date_creation)
ORDER BY jour ASC;

SELECT
    mode_consommation,
    COUNT(*) AS nombre_commandes,
    SUM(montant_total) AS montant_total
FROM commande
WHERE numero_unique LIKE 'DEMO-ANA-%'
AND statut = 'TERMINEE'
GROUP BY mode_consommation;