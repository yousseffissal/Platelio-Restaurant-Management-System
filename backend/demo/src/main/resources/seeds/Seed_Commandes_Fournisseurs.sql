USE restaurant_db;

DROP PROCEDURE IF EXISTS seed_supplier_orders;

DELIMITER $$

CREATE PROCEDURE seed_supplier_orders()
BEGIN

    DECLARE n INT DEFAULT 1;

    DECLARE v_supplier BIGINT;
    DECLARE v_ingredient BIGINT;
    DECLARE v_order BIGINT;

    DECLARE v_status VARCHAR(20);
    DECLARE v_decision VARCHAR(20);
    DECLARE v_date DATETIME;

    DECLARE v_qty DOUBLE;
    DECLARE v_received DOUBLE;
    DECLARE v_price DECIMAL(10,2);

    DECLARE v_reference VARCHAR(40);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    IF EXISTS (
        SELECT 1 FROM commande_fournisseur
        WHERE reference LIKE 'DEMO-CF-%'
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Seed fournisseurs déjà importé.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM fournisseur
        WHERE raison_sociale LIKE 'DEMO - %'
    ) OR NOT EXISTS (
        SELECT 1 FROM ingredient
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Fournisseurs ou ingrédients manquants.';
    END IF;

    START TRANSACTION;

    WHILE n <= 60 DO

        SELECT id INTO v_supplier
        FROM fournisseur
        WHERE raison_sociale LIKE 'DEMO - %'
        ORDER BY RAND()
        LIMIT 1;

        SELECT id INTO v_ingredient
        FROM ingredient
        ORDER BY RAND()
        LIMIT 1;

        SET v_reference = CONCAT(
            'DEMO-CF-',
            LPAD(n, 4, '0')
        );

        SET v_date = DATE_SUB(
            NOW(),
            INTERVAL FLOOR(RAND() * 29) DAY
        );

        SET v_status = ELT(
            1 + FLOOR(RAND() * 7),
            'BROUILLON',
            'ENVOYEE',
            'PARTIELLEMENT_RECUE',
            'RECUE',
            'RECUE',
            'RECUE',
            'ANNULEE'
        );

        SET v_qty = 20 + FLOOR(RAND() * 100);
        SET v_price = 5 + FLOOR(RAND() * 30);

        SET v_received = CASE
            WHEN v_status = 'RECUE'
                THEN v_qty

            WHEN v_status = 'PARTIELLEMENT_RECUE'
                THEN FLOOR(v_qty / 2)

            ELSE 0
        END;

        INSERT INTO commande_fournisseur (
            fournisseur_id,
            reference,
            date_creation,
            date_livraison_prevue,
            statut,
            montant_total
        )
        VALUES (
            v_supplier,
            v_reference,
            v_date,
            DATE_ADD(DATE(v_date), INTERVAL 3 DAY),
            v_status,
            v_qty * v_price
        );

        SET v_order = LAST_INSERT_ID();

        INSERT INTO ligne_commande_fournisseur (
            commande_fournisseur_id,
            ingredient_id,
            quantite_commandee,
            quantite_recue,
            prix_unitaire_achat
        )
        VALUES (
            v_order,
            v_ingredient,
            v_qty,
            v_received,
            v_price
        );

        IF v_status <> 'BROUILLON' THEN

            SET v_decision = CASE

                WHEN v_status = 'ANNULEE'
                    THEN 'REFUSEE'

                WHEN v_status = 'ENVOYEE'
                    THEN 'EN_ATTENTE'

                ELSE 'ACCEPTEE'

            END;

            INSERT INTO invitation_fournisseur (
                commande_id,
                empreinte,
                destinataire,
                bon_json,
                cree_le,
                expire_le,
                etat_envoi,
                decision,
                repondu_le
            )
            VALUES (
                v_order,
                SHA2(UUID(), 256),
                'demo@example.invalid',
                '{}',
                v_date,
                DATE_ADD(v_date, INTERVAL 3 DAY),
                'LIEN_MANUEL',
                v_decision,
                IF(
                    v_decision = 'EN_ATTENTE',
                    NULL,
                    DATE_ADD(v_date, INTERVAL 2 HOUR)
                )
            );

        END IF;

        SET n = n + 1;

    END WHILE;

    COMMIT;

END$$

DELIMITER ;

CALL seed_supplier_orders();

DROP PROCEDURE IF EXISTS seed_supplier_orders;