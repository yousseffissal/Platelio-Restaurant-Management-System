USE restaurant_db;

START TRANSACTION;

-- Clients fictifs pour les évaluations de démonstration
CREATE TEMPORARY TABLE demo_avis_clients (
    numero INT PRIMARY KEY
);

INSERT INTO demo_avis_clients (numero) VALUES
(1),(2),(3),(4),(5),(6),(7),(8),(9),(10),
(11),(12),(13),(14),(15),(16),(17),(18),(19),(20),
(21),(22),(23),(24),(25),(26),(27),(28),(29),(30);

-- Création des clients fictifs
INSERT INTO client (nom, prenom, email)
SELECT
    'Demo Avis',
    CONCAT('Client ', d.numero),
    CONCAT('avis-demo-', d.numero, '@example.invalid')
FROM demo_avis_clients d
WHERE NOT EXISTS (
    SELECT 1
    FROM client c
    WHERE c.email =
        CONCAT('avis-demo-', d.numero, '@example.invalid')
);

-- Création des comptes désactivés
INSERT INTO compte_client (
    id,
    email_connexion,
    mot_de_passe_hash,
    actif
)
SELECT
    c.id,
    c.email,
    'COMPTE_DEMO_DESACTIVE',
    FALSE
FROM client c
JOIN demo_avis_clients d
    ON c.email =
        CONCAT('avis-demo-', d.numero, '@example.invalid')
WHERE c.nom = 'Demo Avis'
AND NOT EXISTS (
    SELECT 1
    FROM compte_client cc
    WHERE cc.id = c.id
       OR cc.email_connexion = c.email
);

-- Ajout des évaluations fictives
INSERT INTO evaluation_produit (
    client_id,
    produit_id,
    note
)
SELECT
    cc.id,
    p.id,
    CASE
        WHEN MOD(CRC32(CONCAT(p.id, '-', d.numero)), 100) < 3
            THEN 1
        WHEN MOD(CRC32(CONCAT(p.id, '-', d.numero)), 100) < 9
            THEN 2
        WHEN MOD(CRC32(CONCAT(p.id, '-', d.numero)), 100) < 24
            THEN 3
        WHEN MOD(CRC32(CONCAT(p.id, '-', d.numero)), 100) < 60
            THEN 4
        ELSE 5
    END
FROM produit p
CROSS JOIN demo_avis_clients d
JOIN compte_client cc
    ON cc.email_connexion =
        CONCAT('avis-demo-', d.numero, '@example.invalid')
WHERE d.numero <= 8 + MOD(CRC32(CAST(p.id AS CHAR)), 23)
AND cc.actif = FALSE
AND cc.mot_de_passe_hash = 'COMPTE_DEMO_DESACTIVE'
AND NOT EXISTS (
    SELECT 1
    FROM evaluation_produit e
    WHERE e.client_id = cc.id
      AND e.produit_id = p.id
);

DROP TEMPORARY TABLE demo_avis_clients;

COMMIT;