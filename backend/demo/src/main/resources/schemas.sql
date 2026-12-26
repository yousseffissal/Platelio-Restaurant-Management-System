-- ============================================================================
--  LDD GLOBAL - Application de gestion de restaurant
--  SGBD cible : MySQL 8.0.16+ / MariaDB 10.4+ (InnoDB)
--  Installation initiale uniquement (base absente ou vide).
--  Ne supprime jamais une base existante. Pour une base déjà installée,
--  appliquer les migrations nécessaires, puis les scripts de seeds.
--  Convention : tables en snake_case, PK = id, FK = <table>_id
--  Les enums Java sont stockés en VARCHAR (@Enumerated(EnumType.STRING)) + CHECK
-- ============================================================================

SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS restaurant_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE restaurant_db;

-- ============================================================================
-- MODULE 1 : PERSONNEL & SECURITE
-- ============================================================================

CREATE TABLE employe (
    id                    BIGINT AUTO_INCREMENT PRIMARY KEY,
    matricule             VARCHAR(30)  NOT NULL UNIQUE,
    nom                   VARCHAR(80)  NOT NULL,
    prenom                VARCHAR(80)  NOT NULL,
    telephone             VARCHAR(20),
    email                 VARCHAR(120) NOT NULL UNIQUE,
    mot_de_passe_hash     VARCHAR(255) NOT NULL,            -- BCrypt (authentifier())
    role                  VARCHAR(20)  NOT NULL,            -- RoleEmploye
    actif                 BOOLEAN      NOT NULL DEFAULT TRUE,
    disponible_livraison  BOOLEAN      NOT NULL DEFAULT FALSE,
    CONSTRAINT ck_employe_role CHECK (role IN
        ('RESPONSABLE','SERVEUR','CUISINIER','CAISSIER','LIVREUR'))
) ENGINE=InnoDB;

CREATE TABLE session_employe (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    employe_id        BIGINT NOT NULL,
    jti               CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    date_creation     DATETIME NOT NULL,
    date_expiration   DATETIME NOT NULL,
    date_revocation   DATETIME NULL,
    user_agent        VARCHAR(255) NULL,
    CONSTRAINT uk_session_jti UNIQUE (jti),
    CONSTRAINT fk_session_employe FOREIGN KEY (employe_id)
        REFERENCES employe(id) ON DELETE CASCADE,
    CONSTRAINT ck_session_dates CHECK (date_expiration > date_creation),
    INDEX idx_session_employe_active (employe_id, date_revocation, date_expiration),
    INDEX idx_session_expiration (date_expiration)
) ENGINE=InnoDB;

CREATE TABLE affectation_horaire (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    employe_id       BIGINT      NOT NULL,
    date             DATE        NOT NULL,
    heure_debut      TIME        NOT NULL,
    heure_fin        TIME        NOT NULL,
    service_ou_poste VARCHAR(60) NOT NULL,                  -- ex: Midi / Soir / Cuisine chaude
    CONSTRAINT fk_affect_employe FOREIGN KEY (employe_id) REFERENCES employe(id),
    CONSTRAINT ck_affect_heures CHECK (heure_fin > heure_debut),
    INDEX idx_affect_employe_date (employe_id, date)
) ENGINE=InnoDB;

CREATE TABLE journal_action (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    employe_id   BIGINT       NOT NULL,
    date_heure   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    type_action  VARCHAR(60)  NOT NULL,
    details      TEXT,
    CONSTRAINT fk_journal_employe FOREIGN KEY (employe_id) REFERENCES employe(id),
    INDEX idx_journal_employe_date (employe_id, date_heure)
) ENGINE=InnoDB;

-- ============================================================================
-- MODULE 2 : CLIENTS & SALLE (tables, reservations)
-- ============================================================================

CREATE TABLE client (
    id                 BIGINT AUTO_INCREMENT PRIMARY KEY,
    nom                VARCHAR(80)  NOT NULL,
    prenom             VARCHAR(80)  NOT NULL,
    telephone          VARCHAR(20),
    email              VARCHAR(120) UNIQUE,
    adresse_livraison  VARCHAR(255)
) ENGINE=InnoDB;

CREATE TABLE compte_client (
    id                 BIGINT PRIMARY KEY,
    email_connexion    VARCHAR(120) NOT NULL UNIQUE,
    mot_de_passe_hash  VARCHAR(255) NOT NULL,
    actif              BOOLEAN NOT NULL DEFAULT TRUE,
    date_creation      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_compte_client FOREIGN KEY (id)
        REFERENCES client(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dates de session stockées en UTC.
CREATE TABLE session_client (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    client_id         BIGINT NOT NULL,
    jti               CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    date_creation     DATETIME NOT NULL,
    date_expiration   DATETIME NOT NULL,
    date_revocation   DATETIME NULL,
    CONSTRAINT uk_session_client_jti UNIQUE (jti),
    CONSTRAINT fk_session_compte_client FOREIGN KEY (client_id)
        REFERENCES compte_client(id) ON DELETE CASCADE,
    CONSTRAINT ck_session_client_dates CHECK (date_expiration > date_creation),
    INDEX idx_session_client_active (client_id, date_revocation, date_expiration),
    INDEX idx_session_client_expiration (date_expiration)
) ENGINE=InnoDB;

CREATE TABLE table_restaurant (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    numero        INT         NOT NULL UNIQUE,
    capacite      INT         NOT NULL,
    localisation  VARCHAR(60),                              -- terrasse, salle, etage...
    statut        VARCHAR(20) NOT NULL DEFAULT 'LIBRE',     -- StatutTable
    CONSTRAINT ck_table_capacite CHECK (capacite > 0),
    CONSTRAINT ck_table_statut CHECK (statut IN
        ('LIBRE','OCCUPEE','RESERVEE','HORS_SERVICE'))
) ENGINE=InnoDB;

CREATE TABLE reservation (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    client_id         BIGINT      NOT NULL,
    table_id          BIGINT,                               -- 0..1 (attribuee plus tard)
    date_heure        DATETIME    NOT NULL,
    nombre_personnes  INT         NOT NULL,
    statut            VARCHAR(20) NOT NULL DEFAULT 'EN_ATTENTE', -- StatutReservation
    notes             VARCHAR(255),
    CONSTRAINT fk_resa_client FOREIGN KEY (client_id) REFERENCES client(id),
    CONSTRAINT fk_resa_table  FOREIGN KEY (table_id)  REFERENCES table_restaurant(id),
    CONSTRAINT ck_resa_nb CHECK (nombre_personnes > 0),
    CONSTRAINT ck_resa_statut CHECK (statut IN
        ('EN_ATTENTE','CONFIRMEE','ANNULEE','HONOREE','NON_HONOREE')),
    INDEX idx_resa_table_date (table_id, date_heure)
) ENGINE=InnoDB;

-- ============================================================================
-- MODULE 3 : CATALOGUE, MENUS, RECETTES  (+ stock : ingredient en amont)
-- ============================================================================

-- Ingredient est cree ici car reference par ligne_recette ; il appartient au module STOCKS
CREATE TABLE ingredient (
    id                       BIGINT AUTO_INCREMENT PRIMARY KEY,
    code                     VARCHAR(30)  NOT NULL UNIQUE,
    designation              VARCHAR(120) NOT NULL,
    unite_mesure             VARCHAR(10)  NOT NULL,         -- UniteMesure
    quantite_disponible      DOUBLE       NOT NULL DEFAULT 0, -- denormalise = somme des lots
    seuil_minimal            DOUBLE       NOT NULL DEFAULT 0,
    conditions_conservation  VARCHAR(255),
    CONSTRAINT ck_ingr_unite CHECK (unite_mesure IN
        ('KG','G','L','ML','UNITE','PORTION')),
    CONSTRAINT ck_ingr_qte CHECK (quantite_disponible >= 0)
) ENGINE=InnoDB;

CREATE TABLE categorie_produit (
    id        BIGINT AUTO_INCREMENT PRIMARY KEY,
    nom       VARCHAR(80) NOT NULL UNIQUE,
    `type`    VARCHAR(20) NOT NULL,
    actif     BOOLEAN NOT NULL DEFAULT TRUE,
    code_base VARCHAR(20) NULL UNIQUE,
    CONSTRAINT ck_categorie_type CHECK (`type` IN
        ('ENTREE','PLAT','DESSERT','BOISSON','ACCOMPAGNEMENT','AUTRE')),
    CONSTRAINT ck_categorie_base CHECK (code_base IS NULL OR code_base = `type`),
    UNIQUE KEY uk_categorie_id_type (id, `type`)
) ENGINE=InnoDB;

-- Une catégorie de base par ancien type. Le code stable est indépendant du nom affiché.
INSERT INTO categorie_produit (nom, `type`, code_base)
SELECT d.nom, d.type, d.type
FROM (
    SELECT 'Entrées' AS nom, 'ENTREE' AS `type`
    UNION ALL SELECT 'Plats', 'PLAT'
    UNION ALL SELECT 'Desserts', 'DESSERT'
    UNION ALL SELECT 'Boissons', 'BOISSON'
    UNION ALL SELECT 'Accompagnements', 'ACCOMPAGNEMENT'
    UNION ALL SELECT 'Autres', 'AUTRE'
) AS d
WHERE NOT EXISTS (SELECT 1 FROM categorie_produit c WHERE c.code_base = d.type);

CREATE TABLE produit (
    id                          BIGINT AUTO_INCREMENT PRIMARY KEY,
    nom                         VARCHAR(120)  NOT NULL,
    description                 TEXT,
    prix_unitaire               DECIMAL(10,2) NOT NULL,
    categorie                   VARCHAR(20)   NOT NULL,     -- type fixe CategorieProduit
    categorie_id                BIGINT        NOT NULL,     -- catégorie dynamique
    disponible_manuellement     BOOLEAN       NOT NULL DEFAULT TRUE,
    temps_preparation_estime_min INT          NOT NULL DEFAULT 0,
    est_special                 BOOLEAN      NOT NULL DEFAULT FALSE, -- plat individuel de la carte spéciale
    image_url                   VARCHAR(500),                 -- chemin /uploads/produits/<fichier>, pas le fichier
    CONSTRAINT ck_produit_prix CHECK (prix_unitaire >= 0),
    CONSTRAINT ck_produit_categorie CHECK (categorie IN
        ('ENTREE','PLAT','DESSERT','BOISSON','ACCOMPAGNEMENT','AUTRE')),
    CONSTRAINT fk_produit_categorie_dynamique FOREIGN KEY (categorie_id, categorie)
        REFERENCES categorie_produit(id, `type`),
    INDEX idx_produit_categorie (categorie)
) ENGINE=InnoDB;

-- Préférences et évaluations des clients connectés.
CREATE TABLE favori_client (
    client_id    BIGINT NOT NULL,
    produit_id   BIGINT NOT NULL,
    date_ajout   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (client_id, produit_id),
    CONSTRAINT fk_favori_compte FOREIGN KEY (client_id)
        REFERENCES compte_client(id) ON DELETE CASCADE,
    CONSTRAINT fk_favori_produit FOREIGN KEY (produit_id)
        REFERENCES produit(id) ON DELETE CASCADE,
    INDEX idx_favori_produit (produit_id)
) ENGINE=InnoDB;

CREATE TABLE evaluation_produit (
    client_id         BIGINT NOT NULL,
    produit_id        BIGINT NOT NULL,
    note              TINYINT UNSIGNED NOT NULL,
    date_creation     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_modification DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (client_id, produit_id),
    CONSTRAINT ck_evaluation_note CHECK (note BETWEEN 1 AND 5),
    CONSTRAINT fk_evaluation_compte FOREIGN KEY (client_id)
        REFERENCES compte_client(id) ON DELETE CASCADE,
    CONSTRAINT fk_evaluation_produit FOREIGN KEY (produit_id)
        REFERENCES produit(id) ON DELETE CASCADE,
    INDEX idx_evaluation_produit (produit_id)
) ENGINE=InnoDB;

CREATE TABLE recette (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    produit_id    BIGINT NOT NULL UNIQUE,                   -- Produit 1 -> 0..1 Recette
    instructions  TEXT,
    CONSTRAINT fk_recette_produit FOREIGN KEY (produit_id) REFERENCES produit(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE ligne_recette (
    id                    BIGINT AUTO_INCREMENT PRIMARY KEY,
    recette_id            BIGINT      NOT NULL,
    ingredient_id         BIGINT      NOT NULL,
    quantite_necessaire   DOUBLE      NOT NULL,
    unite                 VARCHAR(10) NOT NULL,             -- UniteMesure
    CONSTRAINT fk_lr_recette    FOREIGN KEY (recette_id)    REFERENCES recette(id) ON DELETE CASCADE,
    CONSTRAINT fk_lr_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredient(id),
    CONSTRAINT ck_lr_qte CHECK (quantite_necessaire > 0),
    CONSTRAINT ck_lr_unite CHECK (unite IN ('KG','G','L','ML','UNITE','PORTION')),
    UNIQUE KEY uk_lr_recette_ingredient (recette_id, ingredient_id)
) ENGINE=InnoDB;

CREATE TABLE menu_special (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    titre             VARCHAR(120)  NOT NULL,
    description       TEXT,
    prix_forfaitaire  DECIMAL(10,2) NOT NULL,
    date_debut        DATE          NOT NULL,
    date_fin          DATE          NOT NULL,
    actif             BOOLEAN       NOT NULL DEFAULT TRUE,
    CONSTRAINT ck_menu_dates CHECK (date_fin >= date_debut),
    CONSTRAINT ck_menu_prix CHECK (prix_forfaitaire >= 0)
) ENGINE=InnoDB;

CREATE TABLE menu_special_produit (                          -- MenuSpecial 0..* <-> 1..* Produit
    menu_special_id BIGINT NOT NULL,
    produit_id      BIGINT NOT NULL,
    PRIMARY KEY (menu_special_id, produit_id),
    CONSTRAINT fk_msp_menu    FOREIGN KEY (menu_special_id) REFERENCES menu_special(id) ON DELETE CASCADE,
    CONSTRAINT fk_msp_produit FOREIGN KEY (produit_id)      REFERENCES produit(id)
) ENGINE=InnoDB;

CREATE TABLE promotion (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    code                VARCHAR(30)  NOT NULL UNIQUE,
    libelle             VARCHAR(120) NOT NULL,
    pourcentage_remise  DOUBLE       NOT NULL,
    quantite_min        INT          NOT NULL DEFAULT 1, -- unités du même produit
    debut               DATETIME     NOT NULL,
    fin                 DATETIME     NULL, -- NULL : promotion sans expiration
    active              BOOLEAN      NOT NULL DEFAULT TRUE,
    CONSTRAINT ck_promo_quantite_min CHECK (quantite_min BETWEEN 1 AND 99),
    CONSTRAINT ck_promo_pct CHECK (pourcentage_remise > 0 AND pourcentage_remise <= 100),
    CONSTRAINT ck_promo_dates CHECK (fin >= debut)
) ENGINE=InnoDB;

CREATE TABLE produit_promotion (                             -- Produit 0..* <-> 0..* Promotion
    produit_id   BIGINT NOT NULL,
    promotion_id BIGINT NOT NULL,
    PRIMARY KEY (produit_id, promotion_id),
    CONSTRAINT fk_pp_produit   FOREIGN KEY (produit_id)   REFERENCES produit(id) ON DELETE CASCADE,
    CONSTRAINT fk_pp_promotion FOREIGN KEY (promotion_id) REFERENCES promotion(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE option_personnalisable (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    libelle          VARCHAR(100)  NOT NULL,
    type_option      VARCHAR(20)   NOT NULL,                -- TypeOption
    supplement_prix  DECIMAL(10,2) NOT NULL DEFAULT 0,
    CONSTRAINT ck_opt_type CHECK (type_option IN
        ('SUPPLEMENT','SANS_INGREDIENT','CUISSON','TAILLE','AUTRE')),
    CONSTRAINT ck_opt_prix CHECK (supplement_prix >= 0)
) ENGINE=InnoDB;

CREATE TABLE produit_option (                                -- Produit 0..* <-> 0..* Option
    produit_id BIGINT NOT NULL,
    option_id  BIGINT NOT NULL,
    PRIMARY KEY (produit_id, option_id),
    CONSTRAINT fk_po_produit FOREIGN KEY (produit_id) REFERENCES produit(id) ON DELETE CASCADE,
    CONSTRAINT fk_po_option  FOREIGN KEY (option_id)  REFERENCES option_personnalisable(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================================
-- MODULE 4 : STOCKS & FOURNISSEURS
-- ============================================================================

CREATE TABLE fournisseur (
    id                         BIGINT AUTO_INCREMENT PRIMARY KEY,
    raison_sociale             VARCHAR(150) NOT NULL,
    adresse                    VARCHAR(255),
    telephone                  VARCHAR(20),
    email                      VARCHAR(120),
    delai_livraison_prevu_jours INT         NOT NULL DEFAULT 1,
    CONSTRAINT ck_four_delai CHECK (delai_livraison_prevu_jours >= 0)
) ENGINE=InnoDB;

CREATE TABLE lot_ingredient (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    ingredient_id       BIGINT       NOT NULL,
    fournisseur_id      BIGINT,                              -- 0..1
    numero_lot          VARCHAR(50)  NOT NULL,
    quantite_initiale   DOUBLE       NOT NULL,
    quantite_restante   DOUBLE       NOT NULL,
    date_reception      DATE         NOT NULL,
    date_peremption     DATE,
    -- AJOUT par rapport au diagramme : necessaire pour calculer couts et marges (reporting)
    prix_unitaire_achat DECIMAL(10,2),
    CONSTRAINT fk_lot_ingredient  FOREIGN KEY (ingredient_id)  REFERENCES ingredient(id),
    CONSTRAINT fk_lot_fournisseur FOREIGN KEY (fournisseur_id) REFERENCES fournisseur(id),
    CONSTRAINT ck_lot_qte CHECK (quantite_restante >= 0 AND quantite_restante <= quantite_initiale),
    UNIQUE KEY uk_lot_ingredient_numero (ingredient_id, numero_lot),
    INDEX idx_lot_peremption (date_peremption)
) ENGINE=InnoDB;

CREATE TABLE commande_fournisseur (
    id                     BIGINT AUTO_INCREMENT PRIMARY KEY,
    fournisseur_id         BIGINT        NOT NULL,
    reference              VARCHAR(40)   NOT NULL UNIQUE,
    date_creation          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_livraison_prevue  DATE,
    statut                 VARCHAR(20)   NOT NULL DEFAULT 'BROUILLON', -- StatutCommandeFournisseur
    montant_total          DECIMAL(12,2) NOT NULL DEFAULT 0,
    CONSTRAINT fk_cf_fournisseur FOREIGN KEY (fournisseur_id) REFERENCES fournisseur(id),
    CONSTRAINT ck_cf_statut CHECK (statut IN
        ('BROUILLON','ENVOYEE','PARTIELLEMENT_RECUE','RECUE','ANNULEE')),
    INDEX idx_cf_date (date_creation)
) ENGINE=InnoDB;

CREATE TABLE ligne_commande_fournisseur (
    id                     BIGINT AUTO_INCREMENT PRIMARY KEY,
    commande_fournisseur_id BIGINT       NOT NULL,
    ingredient_id          BIGINT        NOT NULL,
    quantite_commandee     DOUBLE        NOT NULL,
    quantite_recue         DOUBLE        NOT NULL DEFAULT 0,
    prix_unitaire_achat    DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_lcf_cf         FOREIGN KEY (commande_fournisseur_id) REFERENCES commande_fournisseur(id) ON DELETE CASCADE,
    CONSTRAINT fk_lcf_ingredient FOREIGN KEY (ingredient_id)           REFERENCES ingredient(id),
    CONSTRAINT ck_lcf_qte CHECK (quantite_commandee > 0 AND quantite_recue >= 0),
    UNIQUE KEY uk_lcf (commande_fournisseur_id, ingredient_id)
) ENGINE=InnoDB;

-- ============================================================================
-- MODULE 5 : COMMANDES, CUISINE, LIVRAISON, FACTURATION
-- ============================================================================

CREATE TABLE poste_cuisine (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    nom                 VARCHAR(60) NOT NULL UNIQUE,
    categorie_associee  VARCHAR(20) NOT NULL,                -- CategorieProduit
    charge_actuelle     INT         NOT NULL DEFAULT 0,
    CONSTRAINT ck_poste_cat CHECK (categorie_associee IN
        ('ENTREE','PLAT','DESSERT','BOISSON','ACCOMPAGNEMENT','AUTRE')),
    CONSTRAINT ck_poste_charge CHECK (charge_actuelle >= 0)
) ENGINE=InnoDB;

CREATE TABLE commande (
    id                          BIGINT AUTO_INCREMENT PRIMARY KEY,
    numero_unique               VARCHAR(30)   NOT NULL UNIQUE,
    date_creation               DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    mode_consommation           VARCHAR(15)   NOT NULL,       -- ModeConsommation
    statut                      VARCHAR(20)   NOT NULL DEFAULT 'EN_ATTENTE', -- StatutCommande
    frais_livraison             DECIMAL(10,2) NOT NULL DEFAULT 0,
    montant_total               DECIMAL(12,2) NOT NULL DEFAULT 0,
    estimation_preparation_min  INT           NOT NULL DEFAULT 0,
    employe_id                  BIGINT,                      -- prend / sert (0..1)
    client_id                   BIGINT,                      -- 0..1
    table_id                    BIGINT,                      -- 0..1 (sur place)
    reservation_id              BIGINT,                      -- 0..1
    CONSTRAINT fk_cmd_employe     FOREIGN KEY (employe_id)     REFERENCES employe(id),
    CONSTRAINT fk_cmd_client      FOREIGN KEY (client_id)      REFERENCES client(id),
    CONSTRAINT fk_cmd_table       FOREIGN KEY (table_id)       REFERENCES table_restaurant(id),
    CONSTRAINT fk_cmd_reservation FOREIGN KEY (reservation_id) REFERENCES reservation(id),
    CONSTRAINT ck_cmd_mode CHECK (mode_consommation IN ('SUR_PLACE','A_EMPORTER','LIVRAISON')),
    CONSTRAINT ck_cmd_statut CHECK (statut IN
        ('EN_ATTENTE','CONFIRMEE','EN_PREPARATION','PRETE','SERVIE','EN_LIVRAISON','LIVREE','TERMINEE','ANNULEE')),
    INDEX idx_cmd_date (date_creation),
    INDEX idx_cmd_statut (statut),
    INDEX idx_cmd_employe (employe_id),
    INDEX idx_cmd_client (client_id)
) ENGINE=InnoDB;

CREATE TABLE ligne_commande (
    id                          BIGINT AUTO_INCREMENT PRIMARY KEY,
    commande_id                 BIGINT        NOT NULL,
    produit_id                  BIGINT        NOT NULL,
    poste_cuisine_id            BIGINT,                      -- 0..1
    quantite                    INT           NOT NULL,
    prix_unitaire_applique      DECIMAL(10,2) NOT NULL,      -- prix fige au moment de la commande
    instructions_particulieres  VARCHAR(255),
    statut_preparation          VARCHAR(20)   NOT NULL DEFAULT 'EN_ATTENTE', -- StatutPreparationLigne
    debut_preparation           DATETIME,
    fin_preparation             DATETIME,
    CONSTRAINT fk_lc_commande FOREIGN KEY (commande_id)     REFERENCES commande(id) ON DELETE CASCADE,
    CONSTRAINT fk_lc_produit  FOREIGN KEY (produit_id)      REFERENCES produit(id),
    CONSTRAINT fk_lc_poste    FOREIGN KEY (poste_cuisine_id) REFERENCES poste_cuisine(id),
    CONSTRAINT ck_lc_qte CHECK (quantite > 0),
    CONSTRAINT ck_lc_statut CHECK (statut_preparation IN
        ('EN_ATTENTE','EN_PREPARATION','PRETE','ANNULEE')),
    INDEX idx_lc_commande (commande_id),
    INDEX idx_lc_produit (produit_id)
) ENGINE=InnoDB;

CREATE TABLE ligne_commande_option (                          -- LigneCommande 0..* <-> 0..* Option
    ligne_commande_id BIGINT NOT NULL,
    option_id         BIGINT NOT NULL,
    PRIMARY KEY (ligne_commande_id, option_id),
    CONSTRAINT fk_lco_ligne  FOREIGN KEY (ligne_commande_id) REFERENCES ligne_commande(id) ON DELETE CASCADE,
    CONSTRAINT fk_lco_option FOREIGN KEY (option_id)         REFERENCES option_personnalisable(id)
) ENGINE=InnoDB;

CREATE TABLE historique_commande (
    id                      BIGINT AUTO_INCREMENT PRIMARY KEY,
    commande_id             BIGINT       NOT NULL,
    employe_id              BIGINT,                          -- 0..1 (systeme possible)
    date_heure              DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ancien_statut           VARCHAR(20),
    nouveau_statut          VARCHAR(20)  NOT NULL,
    description_changement  VARCHAR(255),
    CONSTRAINT fk_hc_commande FOREIGN KEY (commande_id) REFERENCES commande(id) ON DELETE CASCADE,
    CONSTRAINT fk_hc_employe  FOREIGN KEY (employe_id)  REFERENCES employe(id),
    INDEX idx_hc_commande (commande_id, date_heure)
) ENGINE=InnoDB;

CREATE TABLE incident_cuisine (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    commande_id      BIGINT      NOT NULL,
    employe_id       BIGINT      NOT NULL,                   -- signale (1)
    date_signalement DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    type             VARCHAR(30) NOT NULL,                   -- TypeIncidentCuisine
    description      TEXT,
    resolu           BOOLEAN     NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_inc_commande FOREIGN KEY (commande_id) REFERENCES commande(id),
    CONSTRAINT fk_inc_employe  FOREIGN KEY (employe_id)  REFERENCES employe(id),
    CONSTRAINT ck_inc_type CHECK (`type` IN
        ('INGREDIENT_MANQUANT','ERREUR_PREPARATION','PANNE_MATERIEL','RETARD','AUTRE'))
) ENGINE=InnoDB;

CREATE TABLE livraison (
    id                   BIGINT AUTO_INCREMENT PRIMARY KEY,
    commande_id          BIGINT       NOT NULL UNIQUE,       -- Commande 1 -> 0..1 Livraison
    employe_id           BIGINT,                             -- livreur 0..1
    adresse_livraison    VARCHAR(255) NOT NULL,
    telephone_contact    VARCHAR(20)  NOT NULL,
    instructions_client  VARCHAR(255),
    statut               VARCHAR(20)  NOT NULL DEFAULT 'EN_ATTENTE', -- StatutLivraison
    heure_recuperation   DATETIME,
    heure_depart         DATETIME,
    heure_remise         DATETIME,
    motif_echec          VARCHAR(255),
    CONSTRAINT fk_liv_commande FOREIGN KEY (commande_id) REFERENCES commande(id),
    CONSTRAINT fk_liv_employe  FOREIGN KEY (employe_id)  REFERENCES employe(id),
    CONSTRAINT ck_liv_statut CHECK (statut IN
        ('EN_ATTENTE','ASSIGNEE','RECUPEREE','EN_ROUTE','LIVREE','ECHOUEE')),
    INDEX idx_liv_employe (employe_id),
    INDEX idx_liv_statut (statut)
) ENGINE=InnoDB;

CREATE TABLE notification (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    client_id   BIGINT      NOT NULL,                        -- recoit (1)
    livraison_id BIGINT,                                     -- declenche (0..1)
    date_envoi  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    canal       VARCHAR(10) NOT NULL,                        -- CanalNotification
    message     VARCHAR(500) NOT NULL,
    CONSTRAINT fk_notif_client    FOREIGN KEY (client_id)    REFERENCES client(id),
    CONSTRAINT fk_notif_livraison FOREIGN KEY (livraison_id) REFERENCES livraison(id),
    CONSTRAINT ck_notif_canal CHECK (canal IN ('SMS','EMAIL','PUSH'))
) ENGINE=InnoDB;

CREATE TABLE facture (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    commande_id       BIGINT        NOT NULL UNIQUE,         -- Commande 1 -> 1 Facture
    promotion_id      BIGINT,                                -- 0..1
    numero_facture    VARCHAR(30)   NOT NULL UNIQUE,
    date_emission     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    sous_total        DECIMAL(12,2) NOT NULL DEFAULT 0,
    montant_remises   DECIMAL(12,2) NOT NULL DEFAULT 0,
    frais_livraison   DECIMAL(10,2) NOT NULL DEFAULT 0,
    montant_net_a_payer DECIMAL(12,2) NOT NULL DEFAULT 0,
    montant_paye      DECIMAL(12,2) NOT NULL DEFAULT 0,
    statut            VARCHAR(20)   NOT NULL DEFAULT 'EMISE', -- StatutFacture
    CONSTRAINT fk_fact_commande  FOREIGN KEY (commande_id)  REFERENCES commande(id),
    CONSTRAINT fk_fact_promotion FOREIGN KEY (promotion_id) REFERENCES promotion(id),
    CONSTRAINT ck_fact_statut CHECK (statut IN
        ('EMISE','PARTIELLEMENT_PAYEE','PAYEE','ANNULEE','REMBOURSEE'))
) ENGINE=InnoDB;

CREATE TABLE paiement (
    id                      BIGINT AUTO_INCREMENT PRIMARY KEY,
    facture_id              BIGINT        NOT NULL,
    employe_id              BIGINT,                          -- caissier 0..1
    client_id               BIGINT,                          -- 0..1
    montant                 DECIMAL(12,2) NOT NULL,
    date_paiement           DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    mode_paiement           VARCHAR(20)   NOT NULL,          -- ModePaiement
    statut                  VARCHAR(20)   NOT NULL DEFAULT 'VALIDE', -- StatutPaiement
    reference_transaction   VARCHAR(80),
    montant_rembourse       DECIMAL(12,2) NOT NULL DEFAULT 0,
    date_remboursement      DATETIME,
    motif_remboursement     VARCHAR(255),
    CONSTRAINT fk_pai_facture FOREIGN KEY (facture_id) REFERENCES facture(id),
    CONSTRAINT fk_pai_employe FOREIGN KEY (employe_id) REFERENCES employe(id),
    CONSTRAINT fk_pai_client  FOREIGN KEY (client_id)  REFERENCES client(id),
    CONSTRAINT ck_pai_montant CHECK (montant > 0 AND montant_rembourse >= 0),
    CONSTRAINT ck_pai_mode CHECK (mode_paiement IN
        ('ESPECES','CARTE_BANCAIRE','MOBILE','VIREMENT','TICKET_RESTAURANT')),
    CONSTRAINT ck_pai_statut CHECK (statut IN
        ('EN_ATTENTE','VALIDE','ECHOUE','REMBOURSE','PARTIELLEMENT_REMBOURSE')),
    INDEX idx_pai_date (date_paiement),
    INDEX idx_pai_mode (mode_paiement)
) ENGINE=InnoDB;

-- ============================================================================
-- MOUVEMENT DE STOCK (table de jonction : stock x commandes x approvisionnement x employe)
-- ============================================================================

CREATE TABLE mouvement_stock (
    id                       BIGINT AUTO_INCREMENT PRIMARY KEY,
    ingredient_id            BIGINT      NOT NULL,           -- subit (1)
    lot_id                   BIGINT,                         -- 0..1
    employe_id               BIGINT,                         -- enregistre 0..1
    commande_id              BIGINT,                         -- consomme 0..1
    commande_fournisseur_id  BIGINT,                         -- alimente 0..1
    date_mouvement           DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    type                     VARCHAR(20) NOT NULL,           -- TypeMouvementStock
    quantite                 DOUBLE      NOT NULL,
    motif                    VARCHAR(255),
    CONSTRAINT fk_ms_ingredient FOREIGN KEY (ingredient_id)           REFERENCES ingredient(id),
    CONSTRAINT fk_ms_lot        FOREIGN KEY (lot_id)                  REFERENCES lot_ingredient(id),
    CONSTRAINT fk_ms_employe    FOREIGN KEY (employe_id)              REFERENCES employe(id),
    CONSTRAINT fk_ms_commande   FOREIGN KEY (commande_id)             REFERENCES commande(id),
    CONSTRAINT fk_ms_cf         FOREIGN KEY (commande_fournisseur_id) REFERENCES commande_fournisseur(id),
    CONSTRAINT ck_ms_type CHECK (`type` IN
        ('ENTREE','SORTIE_CONSOMMATION','SORTIE_PERTE','SORTIE_PEREMPTION','AJUSTEMENT')),
    INDEX idx_ms_ingredient_date (ingredient_id, date_mouvement),
    INDEX idx_ms_commande (commande_id)
) ENGINE=InnoDB;

-- ============================================================================
-- MODULE 6 : REPORTING  (ServiceReporting n'a pas de table : il LIT les tables
-- ci-dessus). Quelques vues utiles pour simplifier les requetes du service.
-- ============================================================================

CREATE VIEW v_ventes_par_produit AS
SELECT p.id AS produit_id, p.nom, p.categorie,
       DATE(c.date_creation) AS jour,
       SUM(lc.quantite)                           AS quantite_vendue,
       SUM(lc.quantite * lc.prix_unitaire_applique) AS chiffre_affaires
FROM ligne_commande lc
JOIN commande c ON c.id = lc.commande_id AND c.statut <> 'ANNULEE'
JOIN produit  p ON p.id = lc.produit_id
GROUP BY p.id, p.nom, p.categorie, DATE(c.date_creation);

CREATE VIEW v_delai_preparation_commande AS
SELECT c.id AS commande_id, c.mode_consommation, c.date_creation,
       TIMESTAMPDIFF(MINUTE, MIN(lc.debut_preparation), MAX(lc.fin_preparation)) AS delai_min
FROM commande c
JOIN ligne_commande lc ON lc.commande_id = c.id
WHERE lc.fin_preparation IS NOT NULL
GROUP BY c.id, c.mode_consommation, c.date_creation;

CREATE VIEW v_consommation_ingredients AS
SELECT i.id AS ingredient_id, i.designation, DATE(m.date_mouvement) AS jour,
       SUM(m.quantite) AS quantite_consommee
FROM mouvement_stock m
JOIN ingredient i ON i.id = m.ingredient_id
WHERE m.type = 'SORTIE_CONSOMMATION'
GROUP BY i.id, i.designation, DATE(m.date_mouvement);

-- ============================================================================
-- NOTES
--  * Données de démonstration : importer seeds/003_catalogue_demo.sql
--    et seeds/Platelio_Demo_Seed.sql (après création du compte ADMIN).
--  * PostgreSQL : remplacer "BIGINT AUTO_INCREMENT PRIMARY KEY" par
--    "BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY", DOUBLE -> DOUBLE PRECISION,
--    supprimer "ENGINE=InnoDB", TIMESTAMPDIFF -> EXTRACT(EPOCH FROM ...)/60.
--  * Ecarts volontaires vs diagrammes de classes :
--      - employe.mot_de_passe_hash (necessaire a authentifier())
--      - lot_ingredient.prix_unitaire_achat (necessaire aux couts/marges)
--      - tables de jonction pour tous les liens 0..* <-> 0..*
-- ============================================================================

-- MODULE CAISSE : recettes effectivement encaissées
-- Appliquer une seule fois sur la base existante (sans effacer les commandes).
-- MySQL 8 / MariaDB 10.4+, InnoDB. Les anciennes TERMINEE ne sont PAS encaissées rétroactivement.
CREATE TABLE IF NOT EXISTS caisse_journaliere (
    date_jour DATE PRIMARY KEY
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS encaissement (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    date_jour DATE NOT NULL,
    date_encaissement DATETIME(6) NOT NULL,
    caissier_id BIGINT NOT NULL,
    livreur_id BIGINT NULL,
    montant_recu DECIMAL(18,2) NOT NULL,
    CONSTRAINT fk_enc_caisse FOREIGN KEY (date_jour) REFERENCES caisse_journaliere(date_jour),
    CONSTRAINT fk_enc_caissier FOREIGN KEY (caissier_id) REFERENCES employe(id),
    CONSTRAINT fk_enc_livreur FOREIGN KEY (livreur_id) REFERENCES employe(id),
    CONSTRAINT ck_enc_montant CHECK (montant_recu >= 0),
    INDEX idx_enc_jour (date_jour, id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS encaissement_commande (
    commande_id BIGINT PRIMARY KEY,
    encaissement_id BIGINT NOT NULL,
    montant DECIMAL(12,2) NOT NULL,
    mode_consommation VARCHAR(15) NOT NULL,
    CONSTRAINT fk_ec_commande FOREIGN KEY (commande_id) REFERENCES commande(id),
    CONSTRAINT fk_ec_enc FOREIGN KEY (encaissement_id) REFERENCES encaissement(id),
    CONSTRAINT ck_ec_montant CHECK (montant >= 0),
    CONSTRAINT ck_ec_mode CHECK (mode_consommation IN ('SUR_PLACE','A_EMPORTER','LIVRAISON')),
    INDEX idx_ec_enc (encaissement_id)
) ENGINE=InnoDB;
-- Appliquer après 010 sur restaurant_db. Aucun changement des commandes client.
-- Une invitation active par bon de commande, jamais de jeton brut en base.
CREATE TABLE IF NOT EXISTS invitation_fournisseur (
    commande_id BIGINT PRIMARY KEY,
    empreinte CHAR(64) NOT NULL UNIQUE,
    destinataire VARCHAR(120),
    bon_json LONGTEXT NOT NULL,
    cree_le DATETIME(6) NOT NULL,
    expire_le DATETIME(6) NOT NULL,
    etat_envoi VARCHAR(20) NOT NULL,
    decision VARCHAR(20) NOT NULL DEFAULT 'EN_ATTENTE',
    repondu_le DATETIME(6),
    CONSTRAINT fk_invitation_cf FOREIGN KEY (commande_id) REFERENCES commande_fournisseur(id),
    CONSTRAINT ck_invitation_etat CHECK (etat_envoi IN ('EN_COURS','SMTP_ACCEPTE','ECHEC','LIEN_MANUEL')),
    CONSTRAINT ck_invitation_decision CHECK (decision IN ('EN_ATTENTE','ACCEPTEE','REFUSEE'))
) ENGINE=InnoDB;
