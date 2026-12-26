USE restaurant_db;

SET NAMES utf8mb4;

INSERT INTO fournisseur (
    raison_sociale,
    adresse,
    telephone,
    email,
    delai_livraison_prevu_jours
)
SELECT
    d.nom,
    d.adresse,
    d.telephone,
    d.email,
    d.delai
FROM (
    SELECT
        'DEMO - Fresh Market' AS nom,
        'Settat' AS adresse,
        '0600000001' AS telephone,
        'fresh@example.invalid' AS email,
        1 AS delai

    UNION ALL SELECT
        'DEMO - Viandes Atlas',
        'Casablanca',
        '0600000002',
        'viandes@example.invalid',
        2

    UNION ALL SELECT
        'DEMO - Laiterie Centrale',
        'Settat',
        '0600000003',
        'laiterie@example.invalid',
        1

    UNION ALL SELECT
        'DEMO - Saveurs du Maroc',
        'Marrakech',
        '0600000004',
        'saveurs@example.invalid',
        3

    UNION ALL SELECT
        'DEMO - Boissons Distribution',
        'Casablanca',
        '0600000005',
        'boissons@example.invalid',
        2

    UNION ALL SELECT
        'DEMO - Épices et Délices',
        'Rabat',
        '0600000006',
        'epices@example.invalid',
        5
) d
WHERE NOT EXISTS (
    SELECT 1
    FROM fournisseur f
    WHERE f.raison_sociale = d.nom
);