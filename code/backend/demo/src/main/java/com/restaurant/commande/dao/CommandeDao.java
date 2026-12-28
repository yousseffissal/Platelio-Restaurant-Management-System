package com.restaurant.commande.dao;

import com.restaurant.commande.dto.CommandeRequest;
import com.restaurant.commande.model.Commande;
import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.commande.model.StatutCommande;
import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public class CommandeDao extends GenericDao<Commande, Long> {
    private static final String FILTRE =
            " WHERE (? IS NULL OR statut = ?) AND (? IS NULL OR mode_consommation = ?)";

    public CommandeDao(Database db) {
        super(db, "commande", rs -> new Commande(
                rs.getLong("id"),
                rs.getString("numero_unique"),
                rs.getObject("date_creation", LocalDateTime.class),
                ModeConsommation.valueOf(rs.getString("mode_consommation")),
                StatutCommande.valueOf(rs.getString("statut")),
                rs.getBigDecimal("frais_livraison"),
                rs.getBigDecimal("montant_total"),
                rs.getInt("estimation_preparation_min"),
                rs.getObject("employe_id", Long.class),
                rs.getObject("client_id", Long.class),
                rs.getObject("table_id", Long.class),
                rs.getObject("reservation_id", Long.class), rs.getBigDecimal("frais_reservation")
        ));
    }

    public Optional<Commande> lockById(long id) {
        return queryOne("SELECT * FROM commande WHERE id = ? FOR UPDATE", id);
    }

    public Optional<Commande> findByNumero(String numeroUnique) {
        return queryOne("SELECT * FROM commande WHERE numero_unique = ?", numeroUnique);
    }

    public List<Commande> lister(StatutCommande statut, ModeConsommation mode, int limite, int decalage) {
        String s = statut == null ? null : statut.name();
        String m = mode == null ? null : mode.name();
        return query(
                "SELECT * FROM commande" + FILTRE + " ORDER BY date_creation DESC, id DESC LIMIT ? OFFSET ?",
                s, s, m, m, limite, decalage
        );
    }

    public long compter(StatutCommande statut, ModeConsommation mode) {
        String s = statut == null ? null : statut.name();
        String m = mode == null ? null : mode.name();
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement("SELECT COUNT(*) FROM commande" + FILTRE)) {
                ps.setString(1, s);
                ps.setString(2, s);
                ps.setString(3, m);
                ps.setString(4, m);
                try (var rs = ps.executeQuery()) {
                    rs.next();
                    return rs.getLong(1);
                }
            }
        });
    }

    // Les filtres de visibilité sont appliqués en SQL, avant la pagination.
    public com.restaurant.core.PageResult<Commande> listerVisible(
            StatutCommande statut, ModeConsommation mode, Long clientId,
            com.restaurant.core.Role role, int page, int taille) {
        return listerVisible(statut, mode, clientId, role, page, taille, false);
    }

    public com.restaurant.core.PageResult<Commande> listerVisible(
            StatutCommande statut, ModeConsommation mode, Long clientId,
            com.restaurant.core.Role role, int page, int taille, boolean actives) {
        return listerVisible(statut, mode, clientId, role, page, taille, actives, actives);
    }

    public com.restaurant.core.PageResult<Commande> listerVisible(
            StatutCommande statut, ModeConsommation mode, Long clientId,
            com.restaurant.core.Role role, int page, int taille, boolean actives, boolean ancienDabord) {
        return listerVisible(statut, mode, clientId, role, page, taille, actives, ancienDabord, null);
    }

    public com.restaurant.core.PageResult<Commande> listerVisible(
            StatutCommande statut, ModeConsommation mode, Long clientId,
            com.restaurant.core.Role role, int page, int taille, boolean actives, boolean ancienDabord, String recherche) {
        String scope = switch (role) {
            case CLIENT -> " AND client_id = ?";
            case SERVEUR -> " AND mode_consommation = 'SUR_PLACE'";
            case CUISINIER -> " AND statut <> 'EN_ATTENTE' AND (statut <> 'ANNULEE' OR EXISTS (SELECT 1 FROM historique_commande h WHERE h.commande_id = commande.id AND h.nouveau_statut = 'CONFIRMEE'))";
            case CAISSIER, RESPONSABLE -> "";
            default -> " AND 1=0";
        };
        String s = statut == null ? null : statut.name();
        String m = mode == null ? null : mode.name();
        var args = new java.util.ArrayList<Object>();
        java.util.Collections.addAll(args, s, s, m, m);
        if (role == com.restaurant.core.Role.CLIENT) args.add(clientId);
        String filtre = FILTRE + scope + (actives
                ? " AND statut <> 'TERMINEE'" + (statut == null ? " AND statut <> 'ANNULEE'" : "") : "");
        if (recherche != null && !recherche.isBlank()) {
            filtre += " AND LOCATE(?, LOWER(CONCAT_WS(' ', numero_unique, id, DATE_FORMAT(date_creation, '%Y-%m-%d'), DATE_FORMAT(date_creation, '%d/%m/%Y'), REPLACE(statut, '_', ' '), REPLACE(mode_consommation, '_', ' '), CONCAT('table ', table_id), montant_total))) > 0";
            args.add(recherche.trim().toLowerCase(java.util.Locale.ROOT));
        }
        final String filtreFinal = filtre;
        long total = db.withConnection(c -> {
            try (var ps = c.prepareStatement("SELECT COUNT(*) FROM commande" + filtreFinal)) {
                for (int i = 0; i < args.size(); i++) ps.setObject(i + 1, args.get(i));
                try (var rs = ps.executeQuery()) {
                    rs.next();
                    return rs.getLong(1);
                }
            }
        });
        args.add(taille);
        args.add((page - 1) * taille);
        return new com.restaurant.core.PageResult<>(
                query("SELECT * FROM commande" + filtreFinal + (ancienDabord ? " ORDER BY date_creation ASC, id ASC" : " ORDER BY date_creation DESC, id DESC") + " LIMIT ? OFFSET ?",
                args.toArray()),
                page, taille, total);
    }

    public long creer(String numeroUnique, CommandeRequest r, BigDecimal montantTotal, Long employeId) {
        return insert(
                """
                INSERT INTO commande (
                    numero_unique,
                    date_creation,
                    mode_consommation,
                    statut,
                    frais_livraison,
                    montant_total,
                    estimation_preparation_min,
                    employe_id,
                    client_id,
                    table_id,
                    reservation_id
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                numeroUnique,
                LocalDateTime.now(),
                r.modeConsommation().name(),
                StatutCommande.EN_ATTENTE.name(),
                r.fraisLivraisonOuZero(),
                montantTotal,
                r.estimationPreparationMin(),
                employeId,
                r.clientId(),
                r.tableId(),
                r.reservationId()
        );
    }

    public void changerStatut(long id, StatutCommande statut) {
        update("UPDATE commande SET statut = ? WHERE id = ?", statut.name(), id);
    }
}
