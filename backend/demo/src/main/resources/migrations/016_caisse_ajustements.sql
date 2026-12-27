-- Après 015. Sauvegarder la base, arrêter le serveur. Aucune suppression.
USE restaurant_db;
CREATE TABLE IF NOT EXISTS caisse_ajustement (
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

-- Factures historiques manquantes uniquement. Ne pas inventer de moyen de paiement
-- ni réencaisser les anciennes commandes. Reçu = preuve de paiement.
INSERT INTO facture(commande_id,numero_facture,date_emission,sous_total,montant_remises,
                    frais_livraison,montant_net_a_payer,montant_paye,statut)
SELECT c.id,CONCAT('FAC-HIST-',c.id),c.date_creation,
       GREATEST(ec.montant-COALESCE(c.frais_livraison,0),0),0,
       LEAST(COALESCE(c.frais_livraison,0),ec.montant),ec.montant,ec.montant,'PAYEE'
FROM encaissement_commande ec JOIN commande c ON c.id=ec.commande_id
LEFT JOIN facture f ON f.commande_id=c.id WHERE f.id IS NULL AND c.statut='TERMINEE';

-- Commandes non clôturées / annulées créées avant la facturation.
-- Les montants sont ceux de la commande conservée; aucun paiement n'est inventé.
INSERT INTO facture(commande_id,numero_facture,date_emission,sous_total,montant_remises,
                    frais_livraison,montant_net_a_payer,montant_paye,statut)
SELECT c.id,CONCAT('FAC-HIST-',c.id),c.date_creation,
       GREATEST(c.montant_total-COALESCE(c.frais_livraison,0),0),0,
       LEAST(COALESCE(c.frais_livraison,0),c.montant_total),c.montant_total,0,
       CASE WHEN c.statut='ANNULEE' THEN 'ANNULEE' ELSE 'EMISE' END
FROM commande c LEFT JOIN facture f ON f.commande_id=c.id
WHERE f.id IS NULL AND c.statut<>'TERMINEE';

-- Diagnostic uniquement : vérifier manuellement les anciennes factures incohérentes.
SELECT c.id,c.numero_unique,ec.montant,f.montant_paye,f.statut
FROM encaissement_commande ec JOIN commande c ON c.id=ec.commande_id
JOIN facture f ON f.commande_id=c.id
WHERE f.montant_paye <> ec.montant OR f.statut <> 'PAYEE';
