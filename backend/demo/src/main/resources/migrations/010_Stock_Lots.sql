
USE restaurant_db;

START TRANSACTION;

INSERT INTO lot_ingredient (
    ingredient_id,
    numero_lot,
    quantite_initiale,
    quantite_restante,
    date_reception,
    date_peremption,
    fournisseur_id,
    prix_unitaire_achat
)
SELECT
    i.id,
    CONCAT('DEMO-STOCK-', i.id),

    CASE i.unite_mesure
        WHEN 'G' THEN 20000
        WHEN 'KG' THEN 20
        WHEN 'ML' THEN 20000
        WHEN 'L' THEN 20
        WHEN 'UNITE' THEN 200
        WHEN 'PORTION' THEN 200
        ELSE 100
    END,

    CASE i.unite_mesure
        WHEN 'G' THEN 20000
        WHEN 'KG' THEN 20
        WHEN 'ML' THEN 20000
        WHEN 'L' THEN 20
        WHEN 'UNITE' THEN 200
        WHEN 'PORTION' THEN 200
        ELSE 100
    END,

    CURDATE(),
    DATE_ADD(CURDATE(), INTERVAL 30 DAY),
    NULL,
    NULL

FROM ingredient i

WHERE NOT EXISTS (
    SELECT 1
    FROM lot_ingredient l
    WHERE l.ingredient_id = i.id
      AND l.numero_lot = CONCAT('DEMO-STOCK-', i.id)
);

UPDATE ingredient
SET seuil_minimal = CASE unite_mesure
    WHEN 'G' THEN 2000
    WHEN 'KG' THEN 2
    WHEN 'ML' THEN 2000
    WHEN 'L' THEN 2
    WHEN 'UNITE' THEN 20
    WHEN 'PORTION' THEN 20
    ELSE 10
END;

UPDATE ingredient i
SET i.quantite_disponible = (
    SELECT COALESCE(SUM(l.quantite_restante), 0)
    FROM lot_ingredient l
    WHERE l.ingredient_id = i.id
      AND (
          l.date_peremption IS NULL
          OR l.date_peremption >= CURDATE()
      )
);

COMMIT;

UPDATE ingredient i
JOIN (
    SELECT
        ingredient_id,
        SUM(quantite_restante) AS stock
    FROM lot_ingredient
    WHERE date_peremption IS NULL
       OR date_peremption >= CURDATE()
    GROUP BY ingredient_id
    HAVING SUM(quantite_restante) > 0
    ORDER BY ingredient_id
    LIMIT 5
) s ON s.ingredient_id = i.id
SET i.seuil_minimal = s.stock * 1.5;