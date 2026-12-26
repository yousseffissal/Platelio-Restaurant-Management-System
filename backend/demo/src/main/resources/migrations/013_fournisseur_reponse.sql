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
