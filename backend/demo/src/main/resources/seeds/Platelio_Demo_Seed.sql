-- ============================================================================
-- PLATELIO - Personnel, planning et journal de démonstration
-- MySQL 8 / MariaDB 10.4 (XAMPP), base de développement uniquement.
-- Ne supprime ni ne remplace les données existantes, y compris les sessions,
-- les clients, les commandes et le catalogue.
-- Crée les comptes EMP001 à EMP017 manquants. Mot de passe des nouveaux
-- comptes : PlatelioDemo123! (hashs BCrypt de démonstration).
-- Laisser le backend initialiser le compte ADMIN avant l'import.
-- Arrêter le backend et sauvegarder la base avant d'exécuter ce fichier.
-- ============================================================================
SET NAMES utf8mb4;
USE restaurant_db;

DROP PROCEDURE IF EXISTS platelio_seed_demo;
DELIMITER $$

CREATE PROCEDURE platelio_seed_demo()
BEGIN
    DECLARE v_admin_id BIGINT;
    DECLARE v_responsable_id BIGINT;
    DECLARE v_nb_admin INT;
    DECLARE v_now DATETIME;
    DECLARE v_monday DATE;
    DECLARE v_new_employes INT;
    DECLARE v_new_affectations INT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        DROP TEMPORARY TABLE IF EXISTS tmp_platelio_demo_plan;
        DROP TEMPORARY TABLE IF EXISTS tmp_platelio_demo_new;
        DROP TEMPORARY TABLE IF EXISTS tmp_platelio_demo_employes;
        RESIGNAL;
    END;

    DROP TEMPORARY TABLE IF EXISTS tmp_platelio_demo_plan;
    DROP TEMPORARY TABLE IF EXISTS tmp_platelio_demo_new;
    DROP TEMPORARY TABLE IF EXISTS tmp_platelio_demo_employes;

    CREATE TEMPORARY TABLE tmp_platelio_demo_employes (
        matricule VARCHAR(30) PRIMARY KEY,
        nom VARCHAR(80) NOT NULL,
        prenom VARCHAR(80) NOT NULL,
        telephone VARCHAR(20),
        email VARCHAR(120) NOT NULL UNIQUE,
        mot_de_passe_hash VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL,
        actif BOOLEAN NOT NULL,
        disponible_livraison BOOLEAN NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    CREATE TEMPORARY TABLE tmp_platelio_demo_new (
        matricule VARCHAR(30) PRIMARY KEY
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    CREATE TEMPORARY TABLE tmp_platelio_demo_plan (
        employe_id BIGINT NOT NULL,
        jour DATE NOT NULL,
        heure_debut TIME NOT NULL,
        heure_fin TIME NOT NULL,
        service_ou_poste VARCHAR(60) NOT NULL,
        PRIMARY KEY (employe_id, jour)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

    START TRANSACTION;

    -- Le compte ADMIN doit exister; son profil et son mot de passe restent intacts.
    SELECT COUNT(*), MAX(id) INTO v_nb_admin, v_admin_id
    FROM employe
    WHERE matricule = 'ADMIN' AND role = 'RESPONSABLE' AND actif = TRUE;
    IF v_nb_admin <> 1 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'ADMIN actif introuvable. Demarrer le backend avant le seed.';
    END IF;

    SET v_now = NOW();
    SET v_monday = DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY);

    -- 1. Comptes fictifs (17 employés, tous les rôles représentés).
    INSERT INTO tmp_platelio_demo_employes (
        matricule, nom, prenom, telephone, email, mot_de_passe_hash,
        role, actif, disponible_livraison
    ) VALUES
        ('EMP001', 'Bennis', 'Salma', '0600000101', 'emp001@platelio.example', '$2a$12$MV3mL0ITKURlLQADw3Q/0uzJUE8LdAI2x9f/QMh80ilv1wY3ljlEa', 'RESPONSABLE', 1, 0),
        ('EMP002', 'El Amrani', 'Yassine', '0600000102', 'emp002@platelio.example', '$2a$12$cuKvRAh6G9EJPEuxg8GlweUvMDof3aKNxpA9M60.HYhTH05x3bnA6', 'SERVEUR', 1, 0),
        ('EMP003', 'Alaoui', 'Mariam', '0600000103', 'emp003@platelio.example', '$2a$12$qEGv7lAB/E8sTJLKk./d0OXouJ7blrmSw6y5hHw8Wb0lVoVVEFR1i', 'SERVEUR', 1, 0),
        ('EMP004', 'Lahlou', 'Hamza', '0600000104', 'emp004@platelio.example', '$2a$12$B6O9LgDw/8Ak69G1RkI3.uXj/I6RJavhnTwGCjCVfi8JgEs5cFrX2', 'SERVEUR', 1, 0),
        ('EMP005', 'Zahraoui', 'Imane', '0600000105', 'emp005@platelio.example', '$2a$12$ESsSYwIBJK1L6EAetbOzmOZgZvxxmscXycmwY8/xf8tG9JIELCki2', 'SERVEUR', 1, 0),
        ('EMP006', 'Rami', 'Anas', '0600000106', 'emp006@platelio.example', '$2a$12$gL2t/lKnIUKSVrUNcQ058OwzYVGt8mnBmWbMtxj6PHBa4h./91UQW', 'SERVEUR', 0, 0),
        ('EMP007', 'Benali', 'Omar', '0600000107', 'emp007@platelio.example', '$2a$12$.j0lHTDeTObvs9t9YL6xkuK2JDX7bmf8xbDGVudp5bFyTHm1xzGI.', 'CUISINIER', 1, 0),
        ('EMP008', 'Tazi', 'Nour', '0600000108', 'emp008@platelio.example', '$2a$12$lGDhwP1UgsIy4D5XRz9t6uNOK7v3m0XzBSL2zNyJhLZlsPeR4PeTG', 'CUISINIER', 1, 0),
        ('EMP009', 'El Mansouri', 'Mehdi', '0600000109', 'emp009@platelio.example', '$2a$12$C0H4r6UJ6XCjWjNNUruqre7gd8eIJTeFDlS5Pcf0rxCStVGM1NTtu', 'CUISINIER', 1, 0),
        ('EMP010', 'Idrissi', 'Hind', '0600000110', 'emp010@platelio.example', '$2a$12$D9zhRrs6Pgtr71HJ.0CVlOSUSesQzp06FVx48F/Sm5AGUc.O6RaSa', 'CUISINIER', 1, 0),
        ('EMP011', 'Kadiri', 'Sara', '0600000111', 'emp011@platelio.example', '$2a$12$/tl46.Jw0TGkRvHbiJttDuAajOGkkBSWg/PdPzWeRynFAAXKgi3pq', 'CAISSIER', 1, 0),
        ('EMP012', 'Safi', 'Ayoub', '0600000112', 'emp012@platelio.example', '$2a$12$ybxVbnGmXqMm5jpHxo5AZ.C02o6TNyaJ7uWXztrcin7ptyAupBSUG', 'CAISSIER', 1, 0),
        ('EMP013', 'Belkacem', 'Lina', '0600000113', 'emp013@platelio.example', '$2a$12$UUqvUHc4GsIL54zaKDIbhOi/OZmthkEyA3dcRpKHFCPuA2q22pkHe', 'CAISSIER', 1, 0),
        ('EMP014', 'Chraibi', 'Amine', '0600000114', 'emp014@platelio.example', '$2a$12$00Akch4/JhxiSeyQcPTtoeIf.aPfpTcJGMQUE2Pj5z7HVaG84J6Tm', 'LIVREUR', 1, 1),
        ('EMP015', 'Naciri', 'Soufiane', '0600000115', 'emp015@platelio.example', '$2a$12$uq8Jz.b3c5YPodN7klbCkelMbPIYxCaKs96GAs81/y5BCFoprUTiu', 'LIVREUR', 1, 1),
        ('EMP016', 'Berrada', 'Zakaria', '0600000116', 'emp016@platelio.example', '$2a$12$NbIUg9CqigHf6mGKfQFBleAKth2BOuVLyZXC1tHH6ObOGHg4dpUma', 'LIVREUR', 1, 0),
        ('EMP017', 'Amrani', 'Ilyas', '0600000117', 'emp017@platelio.example', '$2a$12$4CBYv6INLzwk96Itz8HvFOWeOaR2gDUaCsBqiKn6aTzkN9g64cT6O', 'LIVREUR', 0, 0);

    -- Ne jamais remplacer un compte déjà existant. Signaler un conflit d'identité.
    IF EXISTS (
        SELECT 1 FROM employe e JOIN tmp_platelio_demo_employes d
            ON e.matricule = d.matricule OR e.email = d.email
        WHERE e.matricule <> d.matricule OR e.email <> d.email
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Conflit matricule/email avec un compte existant. Import annule.';
    END IF;

    INSERT INTO tmp_platelio_demo_new (matricule)
    SELECT d.matricule
    FROM tmp_platelio_demo_employes d
    WHERE NOT EXISTS (
        SELECT 1 FROM employe e WHERE e.matricule = d.matricule
    );
    SET v_new_employes = ROW_COUNT();

    INSERT INTO employe (
        matricule, nom, prenom, telephone, email, mot_de_passe_hash,
        role, actif, disponible_livraison
    )
    SELECT d.matricule, d.nom, d.prenom, d.telephone, d.email, d.mot_de_passe_hash,
           d.role, d.actif, d.disponible_livraison
    FROM tmp_platelio_demo_employes d
    JOIN tmp_platelio_demo_new n ON n.matricule = d.matricule;

    SET v_responsable_id = COALESCE((
        SELECT id FROM employe
        WHERE matricule = 'EMP001' AND role = 'RESPONSABLE' AND actif = TRUE
    ), v_admin_id);

    -- 2. Planning de la semaine en cours pour ADMIN et les employés de démo.
    -- Aucune nouvelle affectation pour une journée déjà planifiée.
    INSERT INTO tmp_platelio_demo_plan (
        employe_id, jour, heure_debut, heure_fin, service_ou_poste
    )
    SELECT
        e.id,
        DATE_ADD(v_monday, INTERVAL j.jour DAY),
        CASE WHEN MOD(e.rotation + j.jour, 2) = 0
             THEN '08:00:00' ELSE '14:00:00' END,
        CASE WHEN MOD(e.rotation + j.jour, 2) = 0
             THEN '16:00:00' ELSE '22:00:00' END,
        CASE e.role
            WHEN 'RESPONSABLE' THEN
                IF(MOD(e.rotation + j.jour, 2) = 0,
                   'Supervision - ouverture', 'Supervision - fermeture')
            WHEN 'SERVEUR' THEN
                IF(MOD(e.rotation + j.jour, 2) = 0,
                   'Service du midi', 'Service du soir')
            WHEN 'CUISINIER' THEN
                IF(MOD(e.rotation + j.jour, 2) = 0,
                   'Cuisine - préparation', 'Cuisine - service du soir')
            WHEN 'CAISSIER' THEN
                IF(MOD(e.rotation + j.jour, 2) = 0,
                   'Caisse - midi', 'Caisse - soir')
            WHEN 'LIVREUR' THEN
                IF(MOD(e.rotation + j.jour, 2) = 0,
                   'Livraison - midi', 'Livraison - soir')
        END
    FROM (
        SELECT id, role,
               CASE WHEN matricule = 'ADMIN' THEN 0
                    ELSE CAST(SUBSTRING(matricule, 4) AS UNSIGNED) END AS rotation
        FROM employe e
        WHERE actif = TRUE
          AND (id = v_admin_id OR EXISTS (
              SELECT 1 FROM tmp_platelio_demo_employes d
              WHERE d.matricule = e.matricule AND d.email = e.email
          ))
    ) AS e
    CROSS JOIN (
        SELECT 0 AS jour UNION ALL SELECT 1 UNION ALL SELECT 2
        UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5
        UNION ALL SELECT 6
    ) AS j
    WHERE MOD(e.rotation + j.jour, 7) < 4
      AND NOT EXISTS (
          SELECT 1 FROM affectation_horaire a
          WHERE a.employe_id = e.id
            AND a.`date` = DATE_ADD(v_monday, INTERVAL j.jour DAY)
      )
    ORDER BY j.jour, e.id;

    SET v_new_affectations = ROW_COUNT();

    INSERT INTO affectation_horaire (
        employe_id, `date`, heure_debut, heure_fin, service_ou_poste
    )
    SELECT employe_id, jour, heure_debut, heure_fin, service_ou_poste
    FROM tmp_platelio_demo_plan ORDER BY jour, employe_id;

    -- 3. Historique entièrement fictif pour le dashboard de développement.
    -- Ajouter des entrées uniquement pour les nouvelles données.
    -- Création des nouveaux comptes uniquement.
    INSERT INTO journal_action (employe_id, date_heure, type_action, details)
    SELECT v_admin_id,
           DATE_SUB(v_now, INTERVAL (14 + MOD(e.id, 8)) DAY),
           'EMPLOYE_CREE',
           CONCAT('Employé ', e.id, ' - ', e.prenom, ' ', e.nom, ' (', e.matricule, ')')
    FROM employe e
    JOIN tmp_platelio_demo_new n ON n.matricule = e.matricule
    WHERE e.id <> v_admin_id;

    -- Deux comptes réactivés et trois modifications de profil.
    INSERT INTO journal_action (employe_id, date_heure, type_action, details)
    SELECT v_admin_id,
           DATE_SUB(v_now, INTERVAL 8 DAY),
           'EMPLOYE_ACTIVE',
           CONCAT('Employé ', e.id, ' - ', e.matricule)
    FROM employe e
    JOIN tmp_platelio_demo_new n ON n.matricule = e.matricule
    WHERE e.matricule IN ('EMP005', 'EMP016');

    INSERT INTO journal_action (employe_id, date_heure, type_action, details)
    SELECT v_responsable_id,
           DATE_SUB(v_now, INTERVAL (24 + MOD(e.id, 36)) HOUR),
           'EMPLOYE_MODIFIE',
           CONCAT('Employé ', e.id, ' - ', e.matricule)
    FROM employe e
    JOIN tmp_platelio_demo_new n ON n.matricule = e.matricule
    WHERE e.matricule IN ('EMP003', 'EMP010', 'EMP014');

    -- Création des nouvelles affectations, répartie entre les responsables.
    INSERT INTO journal_action (employe_id, date_heure, type_action, details)
    SELECT IF(MOD(a.id, 3) = 0, v_responsable_id, v_admin_id),
           DATE_SUB(v_now, INTERVAL (2 + MOD(a.id, 4)) DAY),
           'PLANNING_CREE',
           CONCAT('Affectation ', a.id, ' - Employé ', a.employe_id,
                  ' - ', DATE_FORMAT(a.`date`, '%d/%m/%Y'))
    FROM affectation_horaire a
    JOIN tmp_platelio_demo_plan p
        ON p.employe_id = a.employe_id AND p.jour = a.`date`
        AND p.heure_debut = a.heure_debut AND p.heure_fin = a.heure_fin;

    -- Six modifications récentes de planning (données de journal simulées).
    INSERT INTO journal_action (employe_id, date_heure, type_action, details)
    SELECT IF(MOD(a.id, 2) = 0, v_responsable_id, v_admin_id),
           DATE_SUB(v_now, INTERVAL (15 + MOD(a.id, 180)) MINUTE),
           'PLANNING_MODIFIE',
           CONCAT('Affectation ', a.id, ' - Employé ', a.employe_id,
                  ' - ', DATE_FORMAT(a.`date`, '%d/%m/%Y'))
    FROM affectation_horaire a
    JOIN tmp_platelio_demo_plan p
        ON p.employe_id = a.employe_id AND p.jour = a.`date`
        AND p.heure_debut = a.heure_debut AND p.heure_fin = a.heure_fin
    ORDER BY a.`date`, a.id
    LIMIT 6;

    -- Deux désactivations, cohérentes avec la valeur finale de actif.
    INSERT INTO journal_action (employe_id, date_heure, type_action, details)
    SELECT v_admin_id,
           DATE_SUB(v_now, INTERVAL (1 + MOD(e.id, 5)) HOUR),
           'EMPLOYE_DESACTIVE',
           CONCAT('Employé ', e.id, ' - ', e.matricule)
    FROM employe e
    JOIN tmp_platelio_demo_new n ON n.matricule = e.matricule
    WHERE e.actif = FALSE;

    COMMIT;

    SELECT v_new_employes AS nouveaux_employes,
           v_new_affectations AS nouvelles_affectations,
           (SELECT COUNT(*) FROM employe) AS employes_total,
           (SELECT COUNT(*) FROM journal_action) AS actions_total;

    DROP TEMPORARY TABLE tmp_platelio_demo_plan;
    DROP TEMPORARY TABLE tmp_platelio_demo_new;
    DROP TEMPORARY TABLE tmp_platelio_demo_employes;
END$$

DELIMITER ;
CALL platelio_seed_demo();
DROP PROCEDURE IF EXISTS platelio_seed_demo;
