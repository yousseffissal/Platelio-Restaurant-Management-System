package com.restaurant.fournisseur.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.fournisseur.model.CommandeFournisseur;
import com.restaurant.fournisseur.model.StatutCommandeFournisseur;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;

public class CommandeFournisseurDao extends GenericDao<CommandeFournisseur, Long> implements CommandeFournisseurRepository {
    public CommandeFournisseurDao(Database db) {
        super(db, "commande_fournisseur", rs -> new CommandeFournisseur(rs.getLong("id"), rs.getLong("fournisseur_id"),
                rs.getString("reference"),
                rs.getObject("date_creation", LocalDate.class), rs.getObject("date_livraison_prevue", LocalDate.class),
                StatutCommandeFournisseur.valueOf(rs.getString("statut")), rs.getBigDecimal("montant_total")));
    }

    public Optional<CommandeFournisseur> lockById(long id) {
        return queryOne("SELECT * FROM commande_fournisseur WHERE id = ? FOR UPDATE", id);
    }

    public List<CommandeFournisseur> lister(StatutCommandeFournisseur statut, Long fournisseurId) {
        String s = statut == null ? null : statut.name();
        return query("SELECT * FROM commande_fournisseur WHERE (? IS NULL OR statut = ?) AND (? IS NULL OR fournisseur_id = ?) ORDER BY date_creation DESC, id DESC LIMIT 200",
                s, s, fournisseurId, fournisseurId);
    }

    /** CF-20261211-0001 ; la contrainte d'unicité protège en cas de création simultanée. */
    public String prochaineReference() {
        LocalDate aujourdhui = LocalDate.now();
        long n = db.withConnection(c -> {
            try (PreparedStatement ps = c.prepareStatement("SELECT COUNT(*) FROM commande_fournisseur WHERE date_creation = ?")) {
                ps.setObject(1, aujourdhui);
                try (ResultSet rs = ps.executeQuery()) {
                    rs.next();
                    return rs.getLong(1);
                }
            }
        });
        return "CF-" + aujourdhui.format(DateTimeFormatter.BASIC_ISO_DATE) + "-" + String.format("%04d", n + 1);
    }

    public long creer(CommandeFournisseur c) {
        return insert("INSERT INTO commande_fournisseur (fournisseur_id, reference, date_creation, date_livraison_prevue, statut, montant_total) VALUES (?,?,?,?,?,?)",
                c.fournisseurId(), c.reference(), c.dateCreation(), c.dateLivraisonPrevue(), c.statut().name(),
                c.montantTotal());
    }

    public void mettreAJour(CommandeFournisseur c) {
        update("UPDATE commande_fournisseur SET statut = ? WHERE id = ?", c.statut().name(), c.id());
    }
}
