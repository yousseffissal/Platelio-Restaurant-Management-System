-- ============================================================================
-- PLATELIO - Reset et données de démonstration (MySQL / MariaDB, InnoDB)
-- ATTENTION : uniquement pour une base locale de test.
-- Supprime TOUTES les données des 31 tables du schéma initial, sauf la ligne
-- employe dont le matricule est ADMIN. Les tables, vues et contraintes restent.
-- Faire un export de sauvegarde avant exécution; arrêter le backend.
-- Tous les nouveaux comptes EMP001 à EMP017 :
-- mot de passe DEMO = PlatelioDemo123! (BCrypt $2a$, facteur 12).
-- Les noms, téléphones et emails .example sont fictifs.
-- Le compte ADMIN conserve son id, son profil et son hash existants.
-- ============================================================================
SET NAMES utf8mb4;
USE restaurant_db;

DROP PROCEDURE IF EXISTS platelio_seed_demo_v1;
DELIMITER $$

CREATE PROCEDURE platelio_seed_demo_v1()
BEGIN
    DECLARE v_admin_id BIGINT;
    DECLARE v_responsable_id BIGINT;
    DECLARE v_nb_admin INT;
    DECLARE v_nb_tables INT;
    DECLARE v_nb_expected INT;
    DECLARE v_now DATETIME;
    DECLARE v_today DATE;
    DECLARE v_monday DATE;

    -- En cas d'erreur, annuler toutes les suppressions et insertions.
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    -- Garde-fou : ne rien effacer si le schéma a évolué ou si une table
    -- n'est pas transactionnelle. Les vues ne sont pas comptées.
    SELECT COUNT(*) INTO v_nb_tables
    FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_TYPE = 'BASE TABLE';

    SELECT COUNT(*) INTO v_nb_expected
    FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_TYPE = 'BASE TABLE'
      AND ENGINE = 'InnoDB'
      AND TABLE_NAME IN (
            'affectation_horaire', 'journal_action', 'ligne_recette', 'menu_special_produit', 'produit_promotion',
            'produit_option', 'ligne_commande_fournisseur', 'ligne_commande_option', 'historique_commande', 'incident_cuisine',
            'notification', 'paiement', 'mouvement_stock', 'recette', 'menu_special',
            'option_personnalisable', 'lot_ingredient', 'commande_fournisseur', 'ligne_commande', 'livraison',
            'facture', 'ingredient', 'produit', 'promotion', 'fournisseur',
            'poste_cuisine', 'commande', 'employe', 'reservation', 'client',
            'table_restaurant'
      );

    IF v_nb_tables <> 31 OR v_nb_expected <> 31 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Schema different: aucune donnee supprimee. Verifier schemas.sql.';
    END IF;

    -- ADMIN doit exister, être actif et avoir le rôle RESPONSABLE.
    SELECT COUNT(*), MAX(id) INTO v_nb_admin, v_admin_id
    FROM employe
    WHERE matricule = 'ADMIN'
      AND role = 'RESPONSABLE'
      AND actif = TRUE;

    IF v_nb_admin <> 1 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'ADMIN actif introuvable: aucune donnee supprimee.';
    END IF;

    -- Calendrier relatif à la date du serveur, pas à une date figée.
    SET v_now = NOW();
    SET v_today = CURDATE();
    SET v_monday = DATE_SUB(v_today, INTERVAL WEEKDAY(v_today) DAY);

    -- ========================================================================
    -- 1. RESET : enfants avant parents, sans désactiver les Foreign Keys.
    -- Pas de TRUNCATE ni de réinitialisation AUTO_INCREMENT.
    -- ========================================================================
    DELETE FROM affectation_horaire;
    DELETE FROM journal_action;
    DELETE FROM ligne_recette;
    DELETE FROM menu_special_produit;
    DELETE FROM produit_promotion;
    DELETE FROM produit_option;
    DELETE FROM ligne_commande_fournisseur;
    DELETE FROM ligne_commande_option;
    DELETE FROM historique_commande;
    DELETE FROM incident_cuisine;
    DELETE FROM notification;
    DELETE FROM paiement;
    DELETE FROM mouvement_stock;
    DELETE FROM recette;
    DELETE FROM menu_special;
    DELETE FROM option_personnalisable;
    DELETE FROM lot_ingredient;
    DELETE FROM commande_fournisseur;
    DELETE FROM ligne_commande;
    DELETE FROM livraison;
    DELETE FROM facture;
    DELETE FROM ingredient;
    DELETE FROM produit;
    DELETE FROM promotion;
    DELETE FROM fournisseur;
    DELETE FROM poste_cuisine;
    DELETE FROM commande;
    DELETE FROM employe WHERE id <> v_admin_id;
    DELETE FROM reservation;
    DELETE FROM client;
    DELETE FROM table_restaurant;

    -- ========================================================================
    -- 2. EMPLOYES : 17 comptes fictifs + ADMIN existant = 18 employés.
    -- Deux comptes inactifs. Tous les mots de passe de démonstration sont
    -- identiques côté utilisateur, mais les hashes BCrypt sont indépendants.
    -- ========================================================================
    INSERT INTO employe (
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

    SELECT id INTO v_responsable_id
    FROM employe
    WHERE matricule = 'EMP001';

    -- ========================================================================
    -- 3. AFFECTATIONS : 4 journées par employé actif pendant la semaine
    -- en cours. Chaque employé n'a qu'une affectation par jour.
    -- 16 employés actifs x 4 journées = 64 affectations.
    -- ========================================================================
    INSERT INTO affectation_horaire (
        employe_id, `date`, heure_debut, heure_fin, service_ou_poste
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
        FROM employe
        WHERE actif = TRUE
    ) AS e
    CROSS JOIN (
        SELECT 0 AS jour UNION ALL SELECT 1 UNION ALL SELECT 2
        UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5
        UNION ALL SELECT 6
    ) AS j
    WHERE MOD(e.rotation + j.jour, 7) < 4
    ORDER BY j.jour, e.id;

    -- ========================================================================
    -- 4. JOURNAL : historique fictif du dernier mois.
    -- employe_id désigne l'AUTEUR de l'action (ADMIN ou EMP001).
    -- Les identifiants des cibles sont récupérés depuis les données réelles.
    -- ========================================================================

    -- Création des 17 comptes.
    INSERT INTO journal_action (employe_id, date_heure, type_action, details)
    SELECT v_admin_id,
           DATE_SUB(v_now, INTERVAL (14 + MOD(e.id, 8)) DAY),
           'EMPLOYE_CREE',
           CONCAT('Employé ', e.id, ' - ', e.prenom, ' ', e.nom, ' (', e.matricule, ')')
    FROM employe e
    WHERE e.id <> v_admin_id;

    -- Deux comptes réactivés et trois modifications de profil.
    INSERT INTO journal_action (employe_id, date_heure, type_action, details)
    SELECT v_admin_id,
           DATE_SUB(v_now, INTERVAL 8 DAY),
           'EMPLOYE_ACTIVE',
           CONCAT('Employé ', e.id, ' - ', e.matricule)
    FROM employe e
    WHERE e.matricule IN ('EMP005', 'EMP016');

    INSERT INTO journal_action (employe_id, date_heure, type_action, details)
    SELECT v_responsable_id,
           DATE_SUB(v_now, INTERVAL (24 + MOD(e.id, 36)) HOUR),
           'EMPLOYE_MODIFIE',
           CONCAT('Employé ', e.id, ' - ', e.matricule)
    FROM employe e
    WHERE e.matricule IN ('EMP003', 'EMP010', 'EMP014');

    -- Création des 64 affectations, répartie entre les responsables.
    INSERT INTO journal_action (employe_id, date_heure, type_action, details)
    SELECT IF(MOD(a.id, 3) = 0, v_responsable_id, v_admin_id),
           DATE_SUB(v_now, INTERVAL (2 + MOD(a.id, 4)) DAY),
           'PLANNING_CREE',
           CONCAT('Affectation ', a.id, ' - Employé ', a.employe_id,
                  ' - ', DATE_FORMAT(a.`date`, '%d/%m/%Y'))
    FROM affectation_horaire a;

    -- Six modifications récentes de planning (données de journal simulées).
    INSERT INTO journal_action (employe_id, date_heure, type_action, details)
    SELECT IF(MOD(a.id, 2) = 0, v_responsable_id, v_admin_id),
           DATE_SUB(v_now, INTERVAL (15 + MOD(a.id, 180)) MINUTE),
           'PLANNING_MODIFIE',
           CONCAT('Affectation ', a.id, ' - Employé ', a.employe_id,
                  ' - ', DATE_FORMAT(a.`date`, '%d/%m/%Y'))
    FROM affectation_horaire a
    ORDER BY a.`date`, a.id
    LIMIT 6;

    -- Deux désactivations, cohérentes avec la valeur finale de actif.
    INSERT INTO journal_action (employe_id, date_heure, type_action, details)
    SELECT v_admin_id,
           DATE_SUB(v_now, INTERVAL (1 + MOD(e.id, 5)) HOUR),
           'EMPLOYE_DESACTIVE',
           CONCAT('Employé ', e.id, ' - ', e.matricule)
    FROM employe e
    WHERE e.actif = FALSE;

    -- Vérification des volumes avant validation.
    IF (SELECT COUNT(*) FROM employe) <> 18
       OR (SELECT COUNT(*) FROM affectation_horaire) <> 64
       OR (SELECT COUNT(*) FROM journal_action) <> 94 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Volumes inattendus: transaction annulee.';
    END IF;

    COMMIT;
END$$

DELIMITER ;

CALL platelio_seed_demo_v1();
DROP PROCEDURE IF EXISTS platelio_seed_demo_v1;

-- ============================================================================
-- 5. CONTROLES : ne jamais afficher les hashes de mot de passe.
-- ============================================================================
SELECT role,
       COUNT(*) AS total,
       SUM(actif = TRUE) AS actifs,
       SUM(actif = FALSE) AS inactifs
FROM employe
GROUP BY role
ORDER BY FIELD(role, 'RESPONSABLE', 'SERVEUR', 'CUISINIER', 'CAISSIER', 'LIVREUR');

SELECT
    (SELECT COUNT(*) FROM employe) AS employes,
    (SELECT COUNT(*) FROM employe WHERE actif = TRUE) AS comptes_actifs,
    (SELECT COUNT(*) FROM affectation_horaire) AS affectations_semaine,
    (SELECT COUNT(*) FROM affectation_horaire WHERE `date` = CURDATE()) AS affectations_aujourdhui,
    (SELECT COUNT(*) FROM journal_action) AS actions_journal;

SELECT id, matricule, role, actif
FROM employe
WHERE matricule = 'ADMIN';
