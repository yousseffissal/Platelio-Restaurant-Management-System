-- PLATELIO | Schéma consolidé (migrations 001 à 024)
-- MariaDB 10.4+ / MySQL 8.0.16+. Installation NEUVE uniquement.
-- Aucun DROP, aucune donnée de démonstration; importer seeds.sql ensuite.
-- Si restaurant_db existe: sauvegarder et choisir une NOUVELLE base;
-- modifier les deux USE et le CREATE DATABASE pour le nouveau nom.
-- Tables héritées non référencées dans la version Java examinée, exclues:
-- menu_special, menu_special_produit, option_personnalisable, produit_option,
-- ligne_commande_option. Ne pas supprimer de la base existante sans audit.
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS restaurant_db3 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE restaurant_db3;

-- ========================================================================
-- 01. Personnel et sécurité
-- ========================================================================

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


-- ========================================================================
-- 02. Clients, salle et paramètres
-- ========================================================================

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
        ('LIBRE','OCCUPEE','RESERVEE','HORS_SERVICE')),
    supplement_reservation DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (supplement_reservation >= 0),
    type_utilisation ENUM('AVEC_RESERVATION','SANS_RESERVATION') NOT NULL DEFAULT 'SANS_RESERVATION'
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
        ('EN_ATTENTE','CONFIRMEE','ARRIVEE','ANNULEE','HONOREE','NON_HONOREE','TERMINEE')),
    INDEX idx_resa_table_date (table_id, date_heure),
    reference VARCHAR(40) NOT NULL UNIQUE,
    frais_reservation DECIMAL(12,2) NOT NULL DEFAULT 0,
    arrivee_at DATETIME NULL,
    depart_at DATETIME NULL
) ENGINE=InnoDB;

CREATE TABLE salle_tarif (
 id INT PRIMARY KEY,
 prix_personne DECIMAL(10,2) NOT NULL CHECK (prix_personne >= 0)
) ENGINE=InnoDB;

CREATE TABLE visite_table (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    table_id BIGINT NOT NULL,
    reservation_id BIGINT NULL,
    active_table_id BIGINT NULL UNIQUE,
    debut DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fin DATETIME NULL,
    reprise BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_visite_table FOREIGN KEY (table_id) REFERENCES table_restaurant(id),
    CONSTRAINT fk_visite_reservation FOREIGN KEY (reservation_id) REFERENCES reservation(id),
    CONSTRAINT fk_visite_active FOREIGN KEY (active_table_id) REFERENCES table_restaurant(id),
    UNIQUE KEY uq_visite_reservation (reservation_id)
) ENGINE=InnoDB;

CREATE TABLE restaurant_parametres (
 id INT PRIMARY KEY,
 frais_livraison DECIMAL(10,2) NOT NULL DEFAULT 0,
 telephone VARCHAR(30) NOT NULL DEFAULT '',
 code_remboursement_hash VARCHAR(100) NULL
) ENGINE=InnoDB;


-- ========================================================================
-- 03. Catalogue, recettes et promotions
-- ========================================================================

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
    INDEX idx_produit_categorie (categorie),
    date_creation DATETIME NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_produit_date_creation (date_creation)
) ENGINE=InnoDB;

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
    UNIQUE KEY uk_lr_recette_ingredient (recette_id, ingredient_id),
    retirable BOOLEAN NOT NULL DEFAULT FALSE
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
    CONSTRAINT ck_promo_dates CHECK (fin >= debut),
    supprimee BOOLEAN NOT NULL DEFAULT FALSE
) ENGINE=InnoDB;

CREATE TABLE produit_promotion (                             -- Produit 0..* <-> 0..* Promotion
    produit_id   BIGINT NOT NULL,
    promotion_id BIGINT NOT NULL,
    PRIMARY KEY (produit_id, promotion_id),
    CONSTRAINT fk_pp_produit   FOREIGN KEY (produit_id)   REFERENCES produit(id) ON DELETE CASCADE,
    CONSTRAINT fk_pp_promotion FOREIGN KEY (promotion_id) REFERENCES promotion(id) ON DELETE CASCADE
) ENGINE=InnoDB;


-- ========================================================================
-- 04. Fournisseurs et approvisionnements
-- ========================================================================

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
    prix_unitaire_achat DECIMAL(16,6),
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
    prix_unitaire_achat    DECIMAL(16,6) NOT NULL,
    CONSTRAINT fk_lcf_cf         FOREIGN KEY (commande_fournisseur_id) REFERENCES commande_fournisseur(id) ON DELETE CASCADE,
    CONSTRAINT fk_lcf_ingredient FOREIGN KEY (ingredient_id)           REFERENCES ingredient(id),
    CONSTRAINT ck_lcf_qte CHECK (quantite_commandee > 0 AND quantite_recue >= 0),
    UNIQUE KEY uk_lcf (commande_fournisseur_id, ingredient_id)
) ENGINE=InnoDB;

CREATE TABLE invitation_fournisseur (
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


-- ========================================================================
-- 05. Commandes, cuisine et livraison
-- ========================================================================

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
    INDEX idx_cmd_client (client_id),
    frais_reservation DECIMAL(12,2) NOT NULL DEFAULT 0,
    visite_table_id BIGINT NULL,
    CONSTRAINT fk_cmd_visite_table FOREIGN KEY (visite_table_id) REFERENCES visite_table(id),
    INDEX idx_cmd_visite (visite_table_id)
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

CREATE TABLE ligne_commande_ingredient (
 ligne_commande_id BIGINT NOT NULL,
 ingredient_id BIGINT NOT NULL,
 quantite DECIMAL(18,3) NOT NULL,
 selectionne BOOLEAN NOT NULL DEFAULT TRUE,
 PRIMARY KEY(ligne_commande_id, ingredient_id),
 FOREIGN KEY(ligne_commande_id) REFERENCES ligne_commande(id) ON DELETE CASCADE,
 FOREIGN KEY(ingredient_id) REFERENCES ingredient(id)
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


-- ========================================================================
-- 06. Facturation et caisse
-- ========================================================================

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
        ('EMISE','PARTIELLEMENT_PAYEE','PAYEE','ANNULEE','REMBOURSEE')),
    frais_reservation DECIMAL(12,2) NOT NULL DEFAULT 0,
    INDEX idx_fact_statut_date (statut, date_emission),
    INDEX idx_fact_date (date_emission)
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
    INDEX idx_pai_mode (mode_paiement),
    INDEX idx_pai_facture_date (facture_id,date_paiement)
) ENGINE=InnoDB;

CREATE TABLE caisse_journaliere (
    date_jour DATE PRIMARY KEY
) ENGINE=InnoDB;

CREATE TABLE encaissement (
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
    INDEX idx_enc_jour (date_jour, id),
    mode_paiement VARCHAR(20) NULL,
    CONSTRAINT ck_enc_mode_paiement CHECK (mode_paiement IS NULL OR mode_paiement IN ('ESPECES','CARTE_BANCAIRE','MOBILE','VIREMENT','TICKET_RESTAURANT'))
) ENGINE=InnoDB;

CREATE TABLE encaissement_commande (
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

CREATE TABLE caisse_ajustement (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    commande_id BIGINT NOT NULL,
    paiement_id BIGINT NOT NULL,
    auteur_id BIGINT NOT NULL,
    date_jour DATE NOT NULL,
    date_mouvement DATETIME(6) NOT NULL,
    montant DECIMAL(12,2) NOT NULL,
    mode_paiement VARCHAR(20) NOT NULL,
    type VARCHAR(20) NOT NULL,
    FOREIGN KEY (commande_id) REFERENCES encaissement_commande(commande_id),
    FOREIGN KEY (paiement_id) REFERENCES paiement(id),
    FOREIGN KEY (auteur_id) REFERENCES employe(id),
    FOREIGN KEY (date_jour) REFERENCES caisse_journaliere(date_jour),
    CHECK ((type='REMBOURSEMENT' AND montant<0) OR (type='REENCAISSEMENT' AND montant>0)),
    INDEX idx_ajust_jour (date_jour,id)
) ENGINE=InnoDB;

CREATE TABLE autorisation_remboursement (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,
 paiement_id BIGINT NOT NULL,
 commande_id BIGINT NOT NULL,
 caissier_id BIGINT NOT NULL,
 responsable_id BIGINT NOT NULL,
 serveur_id BIGINT NULL,
 montant DECIMAL(12,2) NOT NULL,
 motif VARCHAR(255) NOT NULL,
 date_creation TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK (montant<0),
 INDEX idx_autorisation_paiement(paiement_id),
 INDEX idx_autorisation_commande(commande_id)
) ENGINE=InnoDB;


-- ========================================================================
-- 07. Stock et exploitation
-- ========================================================================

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
    INDEX idx_ms_commande (commande_id),
    prix_unitaire_snapshot DECIMAL(18,6) NULL,
    ligne_commande_id BIGINT NULL,
    categorie_perte VARCHAR(32) NULL,
    INDEX idx_ms_ligne_stock (ligne_commande_id),
    INDEX idx_ms_type_date (type,date_mouvement)
) ENGINE=InnoDB;

CREATE TABLE controle_stock_journalier (
    date_controle DATE PRIMARY KEY,
    confirme_le DATETIME NOT NULL,
    employe_id BIGINT NOT NULL,
    observation VARCHAR(500),
    CONSTRAINT fk_controle_stock_employe FOREIGN KEY (employe_id) REFERENCES employe(id)
) ENGINE=InnoDB;

CREATE TABLE charge_exploitation (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    reference CHAR(36) NOT NULL UNIQUE,
    date_charge DATE NOT NULL,
    categorie VARCHAR(32) NOT NULL,
    libelle VARCHAR(255) NOT NULL,
    montant DECIMAL(14,2) NOT NULL,
    employe_id BIGINT NOT NULL,
    enregistre_le DATETIME NOT NULL,
    annule_le DATETIME NULL,
    annule_par BIGINT NULL,
    motif_annulation VARCHAR(255) NULL,
    CONSTRAINT ck_charge_montant CHECK (montant > 0),
    CONSTRAINT fk_charge_employe FOREIGN KEY (employe_id) REFERENCES employe(id),
    CONSTRAINT fk_charge_annule FOREIGN KEY (annule_par) REFERENCES employe(id),
    INDEX idx_charge_date (date_charge)
) ENGINE=InnoDB;

-- 08. Vues de reporting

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
       SUM(-m.quantite) AS quantite_consommee
FROM mouvement_stock m
JOIN ingredient i ON i.id = m.ingredient_id
WHERE m.type = 'SORTIE_CONSOMMATION'
GROUP BY i.id, i.designation, DATE(m.date_mouvement);

CREATE OR REPLACE VIEW v_caisse_recettes AS
SELECT e.id AS mouvement_id, ec.commande_id, e.id AS encaissement_id, e.date_jour,
       e.date_encaissement AS date_mouvement, e.caissier_id AS auteur_id, e.livreur_id,
       ec.mode_consommation, ec.montant, e.mode_paiement, 'ENCAISSEMENT' AS type
FROM encaissement_commande ec JOIN encaissement e ON e.id=ec.encaissement_id
UNION ALL
SELECT a.id, a.commande_id, e.id, a.date_jour, a.date_mouvement, a.auteur_id, e.livreur_id,
       ec.mode_consommation, a.montant, a.mode_paiement, a.type
FROM caisse_ajustement a JOIN encaissement_commande ec ON ec.commande_id=a.commande_id
JOIN encaissement e ON e.id=ec.encaissement_id;
