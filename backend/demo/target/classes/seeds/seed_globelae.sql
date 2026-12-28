-- ============================================================================
-- PLATELIO : données de test (base de développement VIDE uniquement)
-- Prérequis, dans l'ordre : schemas.sql, 009_ligne_commande_ingredient.sql,
--                           014_controle_stock_finances.sql, 015 et 016
-- A exécuter UNE seule fois. Ne pas utiliser l'option "continuer après erreur".
-- Mot de passe de tous les comptes TEST : PlatelioDemo123!
-- ============================================================================
SET NAMES utf8mb4;
USE restaurant_db;
START TRANSACTION;

SET @mdp = '$2a$12$MV3mL0ITKURlLQADw3Q/0uzJUE8LdAI2x9f/QMh80ilv1wY3ljlEa';

-- 1. Personnel (un par rôle) ----------------------------------------------
INSERT INTO employe(matricule,nom,prenom,telephone,email,mot_de_passe_hash,role,actif,disponible_livraison) VALUES
('TEST-RESP','Test','Responsable','0600000001','resp@test.example',@mdp,'RESPONSABLE',1,0),
('TEST-SERV','Test','Serveur','0600000002','serv@test.example',@mdp,'SERVEUR',1,0),
('TEST-CUIS','Test','Cuisinier','0600000003','cuis@test.example',@mdp,'CUISINIER',1,0),
('TEST-CAIS','Test','Caissier','0600000004','cais@test.example',@mdp,'CAISSIER',1,0),
('TEST-LIVR','Test','Livreur','0600000005','livr@test.example',@mdp,'LIVREUR',1,1);
SET @resp=(SELECT id FROM employe WHERE matricule='TEST-RESP');
SET @serv=(SELECT id FROM employe WHERE matricule='TEST-SERV');
SET @cuis=(SELECT id FROM employe WHERE matricule='TEST-CUIS');
SET @cais=(SELECT id FROM employe WHERE matricule='TEST-CAIS');
SET @livr=(SELECT id FROM employe WHERE matricule='TEST-LIVR');

INSERT INTO affectation_horaire(employe_id,`date`,heure_debut,heure_fin,service_ou_poste)
SELECT id,CURDATE(),'09:00:00','23:00:00','Test' FROM employe WHERE matricule LIKE 'TEST-%';

-- 2. Client, tables, réservation ------------------------------------------
INSERT INTO client(nom,prenom,telephone,email,adresse_livraison)
VALUES('Test','Client','0611111111','client@test.example','12 rue de Test, Casablanca');
SET @client=LAST_INSERT_ID();
INSERT INTO compte_client(id,email_connexion,mot_de_passe_hash) VALUES(@client,'client@test.example',@mdp);

INSERT INTO table_restaurant(numero,capacite,localisation,statut) VALUES(901,4,'Salle test','OCCUPEE');
SET @t1=LAST_INSERT_ID();
INSERT INTO table_restaurant(numero,capacite,localisation,statut) VALUES(902,2,'Terrasse test','LIBRE');
SET @t2=LAST_INSERT_ID();
INSERT INTO reservation(client_id,table_id,date_heure,nombre_personnes,statut,notes)
VALUES(@client,@t2,CURDATE()+INTERVAL 1 DAY+INTERVAL 20 HOUR,2,'CONFIRMEE','TEST');

-- 3. Produits, postes -----------------------------------------------------
SET @cplat=(SELECT id FROM categorie_produit WHERE code_base='PLAT');
SET @cbois=(SELECT id FROM categorie_produit WHERE code_base='BOISSON');
SET @cdess=(SELECT id FROM categorie_produit WHERE code_base='DESSERT');

INSERT INTO produit(nom,description,prix_unitaire,categorie,categorie_id,temps_preparation_estime_min)
VALUES('TEST Burger','Produit de test',50,'PLAT',@cplat,15);
SET @burger=LAST_INSERT_ID();
INSERT INTO produit(nom,description,prix_unitaire,categorie,categorie_id,temps_preparation_estime_min)
VALUES('TEST Jus orange','Produit de test',20,'BOISSON',@cbois,3);
SET @jus=LAST_INSERT_ID();
INSERT INTO produit(nom,description,prix_unitaire,categorie,categorie_id,temps_preparation_estime_min)
VALUES('TEST Gateau chocolat','Ingredient sans stock',30,'DESSERT',@cdess,5);
SET @gateau=LAST_INSERT_ID();

INSERT INTO promotion(code,libelle,pourcentage_remise,quantite_min,debut)
VALUES(CONCAT('PLATELIO-P-',@jus),'TEST -10% dès 3 jus',10,3,NOW()-INTERVAL 1 DAY);
INSERT INTO produit_promotion(produit_id,promotion_id) VALUES(@jus,LAST_INSERT_ID());

INSERT INTO poste_cuisine(nom,categorie_associee) VALUES('TEST Grill','PLAT');
SET @pplat=LAST_INSERT_ID();
INSERT INTO poste_cuisine(nom,categorie_associee) VALUES('TEST Bar','BOISSON');
SET @pbois=LAST_INSERT_ID();
INSERT INTO poste_cuisine(nom,categorie_associee) VALUES('TEST Patisserie','DESSERT');
SET @pdess=LAST_INSERT_ID();

-- 4. Ingrédients et recettes ----------------------------------------------
INSERT INTO ingredient(code,designation,unite_mesure,seuil_minimal) VALUES
('TEST-VIANDE','TEST Viande','G',1000),('TEST-FROMAGE','TEST Fromage','G',200),
('TEST-PAIN','TEST Pain','UNITE',80),('TEST-TOMATE','TEST Tomate','G',300),
('TEST-ORANGE','TEST Jus','ML',1000),('TEST-CHOCO','TEST Chocolat','G',500);
SET @viande=(SELECT id FROM ingredient WHERE code='TEST-VIANDE');
SET @fromage=(SELECT id FROM ingredient WHERE code='TEST-FROMAGE');
SET @pain=(SELECT id FROM ingredient WHERE code='TEST-PAIN');
SET @tomate=(SELECT id FROM ingredient WHERE code='TEST-TOMATE');
SET @orange=(SELECT id FROM ingredient WHERE code='TEST-ORANGE');
SET @choco=(SELECT id FROM ingredient WHERE code='TEST-CHOCO');

INSERT INTO recette(produit_id) VALUES(@burger);
SET @r=LAST_INSERT_ID();
INSERT INTO ligne_recette(recette_id,ingredient_id,quantite_necessaire,unite) VALUES
(@r,@viande,150,'G'),(@r,@fromage,30,'G'),(@r,@pain,1,'UNITE'),(@r,@tomate,40,'G');
INSERT INTO recette(produit_id) VALUES(@jus);
SET @r=LAST_INSERT_ID();
INSERT INTO ligne_recette(recette_id,ingredient_id,quantite_necessaire,unite) VALUES(@r,@orange,250,'ML');
INSERT INTO recette(produit_id) VALUES(@gateau);
SET @r=LAST_INSERT_ID();
INSERT INTO ligne_recette(recette_id,ingredient_id,quantite_necessaire,unite) VALUES(@r,@choco,80,'G');

-- 5. Fournisseur, commandes fournisseurs, lots ----------------------------
INSERT INTO fournisseur(raison_sociale,adresse,telephone,email,delai_livraison_prevu_jours)
VALUES('TEST Fournisseur','Casablanca','0522000000','fournisseur@test.example',2);
SET @four=LAST_INSERT_ID();

-- ENVOYEE (sans invitation) : la réceptionner débloque le gâteau
INSERT INTO commande_fournisseur(fournisseur_id,reference,date_creation,date_livraison_prevue,statut,montant_total)
VALUES(@four,'TEST-CF-ENVOYEE',CURDATE(),CURDATE()+INTERVAL 2 DAY,'ENVOYEE',200);
INSERT INTO ligne_commande_fournisseur(commande_fournisseur_id,ingredient_id,quantite_commandee,prix_unitaire_achat)
VALUES(LAST_INSERT_ID(),@choco,2000,0.10);
INSERT INTO commande_fournisseur(fournisseur_id,reference,date_creation,statut,montant_total)
VALUES(@four,'TEST-CF-BROUILLON',CURDATE(),'BROUILLON',400);
INSERT INTO ligne_commande_fournisseur(commande_fournisseur_id,ingredient_id,quantite_commandee,prix_unitaire_achat)
VALUES(LAST_INSERT_ID(),@viande,5000,0.08);
INSERT INTO commande_fournisseur(fournisseur_id,reference,date_creation,statut,montant_total)
VALUES(@four,'TEST-CF-PARTIELLE',CURDATE(),'PARTIELLEMENT_RECUE',150);
SET @cfp=LAST_INSERT_ID();
INSERT INTO ligne_commande_fournisseur(commande_fournisseur_id,ingredient_id,quantite_commandee,quantite_recue,prix_unitaire_achat)
VALUES(@cfp,@pain,100,20,1.50);

INSERT INTO lot_ingredient(ingredient_id,fournisseur_id,numero_lot,quantite_initiale,quantite_restante,date_reception,date_peremption,prix_unitaire_achat) VALUES
(@viande,@four,'TEST-VIANDE-A',1200,1200,CURDATE()-INTERVAL 2 DAY,CURDATE()+INTERVAL 3 DAY,0.08),
(@viande,@four,'TEST-VIANDE-B',5000,5000,CURDATE(),CURDATE()+INTERVAL 20 DAY,0.09),
(@fromage,@four,'TEST-FROMAGE-A',1000,1000,CURDATE(),CURDATE()+INTERVAL 30 DAY,0.07),
(@pain,@four,'TEST-PAIN-A',50,50,CURDATE()-INTERVAL 1 DAY,CURDATE()+INTERVAL 5 DAY,1.50),
(@pain,@four,'TEST-PAIN-B',20,20,CURDATE(),CURDATE()+INTERVAL 7 DAY,1.50),
(@tomate,@four,'TEST-TOMATE-A',2000,2000,CURDATE(),CURDATE()+INTERVAL 6 DAY,0.01),
(@tomate,@four,'TEST-TOMATE-PERIME',200,200,CURDATE()-INTERVAL 10 DAY,CURDATE()-INTERVAL 1 DAY,0.01),
(@orange,@four,'TEST-JUS-A',5000,5000,CURDATE(),CURDATE()+INTERVAL 10 DAY,0.02);

INSERT INTO mouvement_stock(ingredient_id,lot_id,type,quantite,motif,date_mouvement,commande_fournisseur_id,prix_unitaire_snapshot)
SELECT ingredient_id,id,'ENTREE',quantite_initiale,'Entrée de stock',date_reception,
       IF(numero_lot='TEST-PAIN-B',@cfp,NULL),prix_unitaire_achat
FROM lot_ingredient WHERE numero_lot LIKE 'TEST-%';

-- 6. Commandes (une par situation) ----------------------------------------
-- C1 en ligne, à confirmer
INSERT INTO commande(numero_unique,date_creation,mode_consommation,statut,montant_total,estimation_preparation_min,client_id)
VALUES('TEST-C1',NOW()-INTERVAL 5 MINUTE,'A_EMPORTER','EN_ATTENTE',50,15,@client);
SET @c1=LAST_INSERT_ID();
-- C2 confirmée, sans fromage
INSERT INTO commande(numero_unique,date_creation,mode_consommation,statut,montant_total,estimation_preparation_min,employe_id,table_id)
VALUES('TEST-C2',NOW()-INTERVAL 15 MINUTE,'SUR_PLACE','CONFIRMEE',50,15,@serv,@t1);
SET @c2=LAST_INSERT_ID();
-- C3 en préparation
INSERT INTO commande(numero_unique,date_creation,mode_consommation,statut,montant_total,estimation_preparation_min,employe_id,table_id)
VALUES('TEST-C3',NOW()-INTERVAL 20 MINUTE,'SUR_PLACE','EN_PREPARATION',140,15,@serv,@t1);
SET @c3=LAST_INSERT_ID();
-- C4 servie, à encaisser
INSERT INTO commande(numero_unique,date_creation,mode_consommation,statut,montant_total,estimation_preparation_min,employe_id,table_id)
VALUES('TEST-C4',NOW()-INTERVAL 60 MINUTE,'SUR_PLACE','SERVIE',70,15,@serv,@t1);
SET @c4=LAST_INSERT_ID();
-- C5 déjà encaissée
INSERT INTO commande(numero_unique,date_creation,mode_consommation,statut,montant_total,estimation_preparation_min,client_id)
VALUES('TEST-C5',NOW()-INTERVAL 90 MINUTE,'A_EMPORTER','TERMINEE',70,15,@client);
SET @c5=LAST_INSERT_ID();
-- C6 livraison prête, à récupérer
INSERT INTO commande(numero_unique,date_creation,mode_consommation,statut,montant_total,estimation_preparation_min,client_id)
VALUES('TEST-C6',NOW()-INTERVAL 40 MINUTE,'LIVRAISON','PRETE',100,15,@client);
SET @c6=LAST_INSERT_ID();
-- C7 livrée, argent à remettre
INSERT INTO commande(numero_unique,date_creation,mode_consommation,statut,frais_livraison,montant_total,estimation_preparation_min,employe_id,client_id)
VALUES('TEST-C7',NOW()-INTERVAL 80 MINUTE,'LIVRAISON','LIVREE',15,65,15,@cais,@client);
SET @c7=LAST_INSERT_ID();
-- C8 annulée
INSERT INTO commande(numero_unique,date_creation,mode_consommation,statut,montant_total,estimation_preparation_min,client_id)
VALUES('TEST-C8',NOW()-INTERVAL 30 MINUTE,'A_EMPORTER','ANNULEE',50,15,@client);
SET @c8=LAST_INSERT_ID();
-- C9 confirmée, rupture au démarrage
INSERT INTO commande(numero_unique,date_creation,mode_consommation,statut,montant_total,estimation_preparation_min,employe_id,table_id)
VALUES('TEST-C9',NOW()-INTERVAL 10 MINUTE,'SUR_PLACE','CONFIRMEE',30,5,@serv,@t1);
SET @c9=LAST_INSERT_ID();

INSERT INTO ligne_commande(commande_id,produit_id,poste_cuisine_id,quantite,prix_unitaire_applique,instructions_particulieres,statut_preparation,debut_preparation,fin_preparation) VALUES
(@c1,@burger,NULL,1,50,NULL,'EN_ATTENTE',NULL,NULL),
(@c2,@burger,@pplat,1,50,'Sans : TEST Fromage','EN_ATTENTE',NULL,NULL),
(@c3,@burger,@pplat,2,50,NULL,'EN_PREPARATION',NOW()-INTERVAL 8 MINUTE,NULL),
(@c3,@jus,@pbois,2,20,NULL,'EN_ATTENTE',NULL,NULL),
(@c4,@burger,@pplat,1,50,NULL,'PRETE',NOW()-INTERVAL 55 MINUTE,NOW()-INTERVAL 40 MINUTE),
(@c4,@jus,@pbois,1,20,NULL,'PRETE',NOW()-INTERVAL 50 MINUTE,NOW()-INTERVAL 47 MINUTE),
(@c5,@burger,@pplat,1,50,NULL,'PRETE',NOW()-INTERVAL 85 MINUTE,NOW()-INTERVAL 70 MINUTE),
(@c5,@jus,@pbois,1,20,NULL,'PRETE',NOW()-INTERVAL 80 MINUTE,NOW()-INTERVAL 77 MINUTE),
(@c6,@burger,@pplat,2,50,NULL,'PRETE',NOW()-INTERVAL 30 MINUTE,NOW()-INTERVAL 12 MINUTE),
(@c7,@burger,@pplat,1,50,NULL,'PRETE',NOW()-INTERVAL 75 MINUTE,NOW()-INTERVAL 60 MINUTE),
(@c8,@burger,NULL,1,50,NULL,'ANNULEE',NULL,NULL),
(@c9,@gateau,@pdess,1,30,NULL,'EN_ATTENTE',NULL,NULL);

INSERT INTO ligne_commande_ingredient(ligne_commande_id,ingredient_id,quantite,selectionne)
SELECT lc.id,lr.ingredient_id,lr.quantite_necessaire*lc.quantite,TRUE
FROM ligne_commande lc JOIN commande c ON c.id=lc.commande_id
JOIN recette r ON r.produit_id=lc.produit_id JOIN ligne_recette lr ON lr.recette_id=r.id
WHERE c.numero_unique LIKE 'TEST-%';
UPDATE ligne_commande_ingredient i JOIN ligne_commande l ON l.id=i.ligne_commande_id
SET i.selectionne=FALSE WHERE l.commande_id=@c2 AND i.ingredient_id=@fromage;

-- Consommation des plats déjà démarrés (lot au plus proche de la péremption)
INSERT INTO mouvement_stock(ingredient_id,lot_id,employe_id,commande_id,type,quantite,motif,date_mouvement,prix_unitaire_snapshot,ligne_commande_id)
SELECT i.ingredient_id,l.id,@cuis,lc.commande_id,'SORTIE_CONSOMMATION',-i.quantite,CONCAT('Ligne ',lc.id),
       lc.debut_preparation,l.prix_unitaire_achat,lc.id
FROM ligne_commande lc
JOIN commande c ON c.id=lc.commande_id
JOIN ligne_commande_ingredient i ON i.ligne_commande_id=lc.id AND i.selectionne=TRUE
JOIN lot_ingredient l ON l.ingredient_id=i.ingredient_id
 AND l.numero_lot IN ('TEST-VIANDE-A','TEST-FROMAGE-A','TEST-PAIN-A','TEST-TOMATE-A','TEST-JUS-A')
WHERE c.numero_unique LIKE 'TEST-%' AND lc.statut_preparation IN ('EN_PREPARATION','PRETE');

-- Une perte (casse)
INSERT INTO mouvement_stock(ingredient_id,lot_id,employe_id,type,quantite,motif,prix_unitaire_snapshot,categorie_perte)
SELECT ingredient_id,id,@cuis,'SORTIE_PERTE',-100,'TEST casse',prix_unitaire_achat,'CASSE'
FROM lot_ingredient WHERE numero_lot='TEST-TOMATE-A';

-- Reste de chaque lot = somme de ses mouvements
UPDATE lot_ingredient l
JOIN (SELECT lot_id,SUM(quantite) AS q FROM mouvement_stock GROUP BY lot_id) m ON m.lot_id=l.id
SET l.quantite_restante=m.q WHERE l.numero_lot LIKE 'TEST-%';

UPDATE poste_cuisine p SET charge_actuelle=(
  SELECT COUNT(*) FROM ligne_commande lc JOIN commande c ON c.id=lc.commande_id
  WHERE lc.poste_cuisine_id=p.id AND c.statut IN ('CONFIRMEE','EN_PREPARATION')
    AND lc.statut_preparation IN ('EN_ATTENTE','EN_PREPARATION'))
WHERE p.nom LIKE 'TEST %';

-- 7. Livraisons -----------------------------------------------------------
INSERT INTO livraison(commande_id,employe_id,adresse_livraison,telephone_contact,statut,heure_recuperation,heure_depart,heure_remise) VALUES
(@c6,@livr,'12 rue de Test, Casablanca','0611111111','ASSIGNEE',NULL,NULL,NULL),
(@c7,@livr,'12 rue de Test, Casablanca','0611111111','LIVREE',
 NOW()-INTERVAL 55 MINUTE,NOW()-INTERVAL 50 MINUTE,NOW()-INTERVAL 30 MINUTE);

-- 8. Historique des statuts ----------------------------------------------
INSERT INTO historique_commande(commande_id,date_heure,nouveau_statut,description_changement)
SELECT id,date_creation,'EN_ATTENTE','Création de la commande' FROM commande WHERE numero_unique LIKE 'TEST-%';
INSERT INTO historique_commande(commande_id,employe_id,date_heure,ancien_statut,nouveau_statut,description_changement)
SELECT c.id,@resp,c.date_creation+INTERVAL s.ordre MINUTE,s.ancien,s.nouveau,'TEST'
FROM commande c JOIN (
  SELECT 1 AS ordre,'EN_ATTENTE' AS ancien,'CONFIRMEE' AS nouveau,'TEST-C2,TEST-C3,TEST-C4,TEST-C5,TEST-C6,TEST-C7,TEST-C9' AS cmds
  UNION ALL SELECT 2,'CONFIRMEE','EN_PREPARATION','TEST-C3,TEST-C4,TEST-C5,TEST-C6,TEST-C7'
  UNION ALL SELECT 3,'EN_PREPARATION','PRETE','TEST-C4,TEST-C5,TEST-C6,TEST-C7'
  UNION ALL SELECT 4,'PRETE','SERVIE','TEST-C4,TEST-C5'
  UNION ALL SELECT 5,'SERVIE','TERMINEE','TEST-C5'
  UNION ALL SELECT 4,'PRETE','EN_LIVRAISON','TEST-C7'
  UNION ALL SELECT 5,'EN_LIVRAISON','LIVREE','TEST-C7'
  UNION ALL SELECT 1,'EN_ATTENTE','ANNULEE','TEST-C8'
) s ON FIND_IN_SET(c.numero_unique,s.cmds)>0;

-- 9. Caisse (C5), charges, incident, avis --------------------------------
INSERT IGNORE INTO caisse_journaliere(date_jour) VALUES(CURDATE());
INSERT INTO encaissement(date_jour,date_encaissement,caissier_id,montant_recu,mode_paiement) VALUES(CURDATE(),NOW(),@cais,70,'ESPECES');
INSERT INTO encaissement_commande(commande_id,encaissement_id,montant,mode_consommation)
VALUES(@c5,LAST_INSERT_ID(),70,'A_EMPORTER');

-- Artificiel : uniquement pour le rapport "paiements par mode"
INSERT INTO facture(commande_id,numero_facture,sous_total,montant_net_a_payer,montant_paye,statut)
VALUES(@c5,'TEST-FAC-1',70,70,70,'PAYEE');
INSERT INTO paiement(facture_id,employe_id,client_id,montant,mode_paiement)
VALUES(LAST_INSERT_ID(),@cais,@client,70,'ESPECES');

INSERT INTO charge_exploitation(reference,date_charge,categorie,libelle,montant,employe_id,enregistre_le) VALUES
(UUID(),CURDATE(),'ENERGIE','TEST électricité',40,@resp,NOW()),
(UUID(),CURDATE(),'LOYER','TEST loyer (jour)',100,@resp,NOW());

INSERT INTO incident_cuisine(commande_id,employe_id,type,description)
VALUES(@c9,@cuis,'INGREDIENT_MANQUANT','TEST : chocolat absent');
INSERT INTO evaluation_produit(client_id,produit_id,note) VALUES(@client,@burger,5);
INSERT INTO favori_client(client_id,produit_id) VALUES(@client,@burger);

COMMIT;

-- Contrôle : stock utilisable par ingrédient
SELECT i.designation,
       COALESCE(SUM(CASE WHEN l.date_peremption IS NULL OR l.date_peremption>=CURDATE()
                         THEN l.quantite_restante END),0) AS stock, i.seuil_minimal
FROM ingredient i LEFT JOIN lot_ingredient l ON l.ingredient_id=i.id
WHERE i.code LIKE 'TEST-%' GROUP BY i.id,i.designation,i.seuil_minimal ORDER BY i.id;
