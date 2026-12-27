-- Après 016. Exécuter une seule fois, dans la base utilisée par Platelio.
-- Les produits existants ont une date inconnue : ne pas les marquer comme nouveaux.
-- Les futurs INSERT utilisent la date du serveur SQL, aucun ON UPDATE.
ALTER TABLE produit ADD COLUMN date_creation DATETIME NULL DEFAULT NULL;
ALTER TABLE produit MODIFY COLUMN date_creation DATETIME NULL DEFAULT CURRENT_TIMESTAMP;
CREATE INDEX idx_produit_date_creation ON produit (date_creation);
