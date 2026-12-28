package com.restaurant.fournisseur.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.fournisseur.model.InvitationFournisseur;
import com.restaurant.fournisseur.model.InvitationFournisseur.Decision;
import com.restaurant.fournisseur.model.InvitationFournisseur.EtatEnvoi;
import java.time.LocalDateTime;
import java.util.Optional;

public class InvitationFournisseurDao extends GenericDao<InvitationFournisseur, Long> {
    public InvitationFournisseurDao(Database db) {
        super(db, "invitation_fournisseur", rs -> new InvitationFournisseur(
                rs.getLong("commande_id"), rs.getString("empreinte"), rs.getString("destinataire"), rs.getString("bon_json"),
                rs.getObject("cree_le", LocalDateTime.class), rs.getObject("expire_le", LocalDateTime.class),
                EtatEnvoi.valueOf(rs.getString("etat_envoi")), Decision.valueOf(rs.getString("decision")),
                rs.getObject("repondu_le", LocalDateTime.class)));
    }

    public Optional<InvitationFournisseur> parCommande(long id) {
        return queryOne("SELECT * FROM invitation_fournisseur WHERE commande_id=?", id);
    }

    public Optional<InvitationFournisseur> parEmpreinte(String hash) {
        return queryOne("SELECT * FROM invitation_fournisseur WHERE empreinte=?", hash);
    }

    public Optional<InvitationFournisseur> verrouiller(long id) {
        return queryOne("SELECT * FROM invitation_fournisseur WHERE commande_id=? FOR UPDATE", id);
    }

    /** Appelé uniquement après verrouillage de la commande parente. */
    public void remplacer(InvitationFournisseur i) {
        update("DELETE FROM invitation_fournisseur WHERE commande_id=?", i.commandeId());
        update("""
                INSERT INTO invitation_fournisseur
                (commande_id, empreinte, destinataire, bon_json, cree_le, expire_le, etat_envoi, decision)
                VALUES (?,?,?,?,?,?,?,?)
                """, i.commandeId(), i.empreinte(), i.destinataire(), i.bonJson(), i.creeLe(), i.expireLe(),
                i.etatEnvoi().name(), i.decision().name());
    }

    public void marquerEnvoi(long id, String hash, EtatEnvoi etat) {
        update("UPDATE invitation_fournisseur SET etat_envoi=? WHERE commande_id=? AND empreinte=?",
                etat.name(), id, hash);
    }

    public void repondre(long id, Decision decision, LocalDateTime date) {
        update("UPDATE invitation_fournisseur SET decision=?, repondu_le=? WHERE commande_id=?",
                decision.name(), date, id);
    }
}
