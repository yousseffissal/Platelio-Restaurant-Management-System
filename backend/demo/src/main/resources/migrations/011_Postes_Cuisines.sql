
INSERT INTO poste_cuisine (
    nom,
    categorie_associee,
    charge_actuelle
)
SELECT
    p.nom,
    p.categorie,
    0
FROM (
    SELECT 'Poste Entrées' AS nom, 'ENTREE' AS categorie
    UNION ALL
    SELECT 'Poste Plats', 'PLAT'
    UNION ALL
    SELECT 'Poste Desserts', 'DESSERT'
    UNION ALL
    SELECT 'Poste Boissons', 'BOISSON'
    UNION ALL
    SELECT 'Poste Accompagnements', 'ACCOMPAGNEMENT'
    UNION ALL
    SELECT 'Poste Autres', 'AUTRE'
) p
WHERE NOT EXISTS (
    SELECT 1
    FROM poste_cuisine pc
    WHERE pc.categorie_associee = p.categorie
);
