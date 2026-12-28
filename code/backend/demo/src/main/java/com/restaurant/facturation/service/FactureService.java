package com.restaurant.facturation.service;

import com.restaurant.catalogue.dao.PromotionProduitDao;
import com.restaurant.commande.dao.CommandeDao;
import com.restaurant.commande.event.CommandeAnnuleeEvent;
import com.restaurant.commande.event.CommandeCreeeEvent;
import com.restaurant.commande.model.Commande;
import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.commande.model.StatutCommande;
import com.restaurant.core.AuthUser;
import com.restaurant.core.Database;
import com.restaurant.core.PageResult;
import com.restaurant.core.Role;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.facturation.dao.FactureDao;
import com.restaurant.facturation.dao.PaiementDao;
import com.restaurant.facturation.dto.FactureDetailDto;
import com.restaurant.facturation.model.Facture;
import com.restaurant.facturation.model.StatutFacture;
import com.restaurant.facturation.pdf.FacturePdf;
import com.restaurant.personnel.dao.JournalDao;
import com.restaurant.personnel.service.JournalService;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.UUID;

/** Construit et suit les factures associées aux commandes. */
public class FactureService {
    private static final DateTimeFormatter FORMAT_NUM = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private static final BigDecimal CENT = new BigDecimal("100");

    private final FactureDao factures;
    private final PaiementDao paiements;
    private final CommandeDao commandes;
    private final Database db;

    public FactureService(FactureDao factures, PaiementDao paiements, CommandeDao commandes, Database db) {
        this.factures = factures;
        this.paiements = paiements;
        this.commandes = commandes;
        this.db = db;
    }

    public record RemboursementAudit(long id, long paiementId, BigDecimal montant, String motif, String date,
            String caissier, String responsable, String serveur) {}

    public java.util.List<RemboursementAudit> remboursements(long factureId) {
        return db.withConnection(conn -> {
            var list = new java.util.ArrayList<RemboursementAudit>();
            try (var ps = conn.prepareStatement("""
                SELECT a.*, CONCAT(c.prenom,' ',c.nom) AS caissier,CONCAT(r.prenom,' ',r.nom) AS responsable,
                CONCAT(s.prenom,' ',s.nom) AS serveur FROM autorisation_remboursement a
                JOIN paiement p ON p.id=a.paiement_id
                LEFT JOIN employe c ON c.id=a.caissier_id LEFT JOIN employe r ON r.id=a.responsable_id
                LEFT JOIN employe s ON s.id=a.serveur_id WHERE p.facture_id=? ORDER BY a.id DESC
                """)) {
                ps.setLong(1, factureId);
                try (var rs = ps.executeQuery()) {
                    while (rs.next()) list.add(new RemboursementAudit(rs.getLong("id"), rs.getLong("paiement_id"),
                            rs.getBigDecimal("montant"), rs.getString("motif"), rs.getTimestamp("date_creation").toLocalDateTime()
                            .toString(), rs.getString("caissier"), rs.getString("responsable"), rs.getString("serveur")));
                }
            }
            return list;
        });
    }

    public FactureDetailDto getById(long id) {
        Facture f = factures.findById(id)
                .orElseThrow(() -> new NotFoundException("Facture introuvable"));
        return detail(f);
    }

    public FactureDetailDto getByCommandeId(long commandeId, AuthUser auteur) {
        Commande c = commandes.findById(commandeId)
                .orElseThrow(() -> new NotFoundException("Commande introuvable"));
        if (auteur != null && auteur.role() == Role.SERVEUR && c.modeConsommation() != ModeConsommation.SUR_PLACE) {
            throw new NotFoundException("Facture introuvable pour cette commande");
        }
        Facture f = factures.findByCommandeId(commandeId)
                .orElseThrow(() -> new NotFoundException("Facture introuvable pour cette commande"));
        return FactureDetailDto.of(
                f,
                paiements.findByFactureId(f.id()),
                c.numeroUnique(),
                c.modeConsommation().name(),
                c.statut().name()
        );
    }

    public FactureDetailDto parReference(String ref) {
        return detail(factures.findByNumero(ref).orElseThrow(() -> new NotFoundException("Facture introuvable")));
    }

    public byte[] addition(long commandeId, AuthUser auteur) {
        try {
            return FacturePdf.creerAddition(getByCommandeId(commandeId, auteur), articlesPdf(commandeId));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public byte[] exporterPdf(long id) {
        FactureDetailDto detail = getById(id);
        try {
            return FacturePdf.creer(detail, articlesPdf(detail.facture().commandeId()));
        } catch (IOException e) {
            throw new UncheckedIOException("Impossible de générer le PDF de la facture", e);
        }
    }

    private java.util.List<String> articlesPdf(long id) {
        return db.withConnection(c -> {
            try (var p = c.prepareStatement("SELECT p.nom,l.quantite,l.prix_unitaire_applique FROM ligne_commande l JOIN produit p ON p.id=l.produit_id WHERE l.commande_id=? ORDER BY l.id")) {
                p.setLong(1, id);
                try (var rs = p.executeQuery()) {
                    var lines = new java.util.ArrayList<String>();
                    while (rs.next()) {
                        var quantite = rs.getInt(2);
                        var prix = rs.getBigDecimal(3);
                        lines.add(quantite+" x "+rs.getString(1)+" : "+prix.multiply(BigDecimal.valueOf(quantite)).toPlainString()+" MAD");
                    }
                    return lines;
                }
            }
        });
    }

    public PageResult<Facture> lister(StatutFacture statut, LocalDate debut, LocalDate fin, int page, int taille) {
        if (debut != null && fin != null && debut.isAfter(fin)) {
            throw new ValidationException("La date de début doit être antérieure ou égale à la date de fin");
        }
        var elements = factures.lister(statut, debut, fin, taille, (page - 1) * taille);
        return new PageResult<>(elements, page, taille, factures.compter(statut, debut, fin));
    }

    public void genererPourCommande(CommandeCreeeEvent e) {
        db.inTransaction(() -> {
            if (factures.findByCommandeId(e.commandeId()).isPresent()) {
                return null;
            }
            // prix_unitaire_applique reflète déjà les éventuelles remises par produit.
            BigDecimal sousTotal = e.lignes().stream()
                    .map(l -> l.prixUnitaireApplique().multiply(BigDecimal.valueOf(l.quantite())))
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);
            BigDecimal net = e.montantTotal().setScale(2, RoundingMode.HALF_UP);
            BigDecimal frais = commandes.findById(e.commandeId())
                    .map(Commande::fraisLivraison)
                    .map(v -> v == null ? BigDecimal.ZERO : v.setScale(2, RoundingMode.HALF_UP))
                    .orElseGet(() -> net.subtract(sousTotal).max(BigDecimal.ZERO));
            BigDecimal reservation = commandes.findById(e.commandeId()).orElseThrow().fraisReservation();
            BigDecimal attenduSansRemise = sousTotal.add(frais).add(reservation);
            BigDecimal remises = attenduSansRemise.subtract(net).max(BigDecimal.ZERO);

            long factureId = factures.creer(
                    e.commandeId(), null, genererNumero(),
                    sousTotal, remises, frais, net
            );
            factures.fraisReservation(factureId, reservation);
            return null;
        });
    }

    /**
     * Garantit l'existence d'une facture verrouillée pour une commande (utile pour
     * les commandes historiques créées avant l'activation du module facturation).
     */
    public Facture assurerPourCommandeVerrouillee(long commandeId) {
        return db.inTransaction(() -> {
            var existante = factures.lockByCommandeId(commandeId);
            if (existante.isPresent()) {
                return existante.get();
            }
            Commande c = commandes.findById(commandeId)
                    .orElseThrow(() -> new NotFoundException("Commande introuvable"));
            BigDecimal frais = (c.fraisLivraison() == null ? BigDecimal.ZERO : c.fraisLivraison())
                    .setScale(2, RoundingMode.HALF_UP);
            BigDecimal net = (c.montantTotal() == null ? BigDecimal.ZERO : c.montantTotal())
                    .setScale(2, RoundingMode.HALF_UP);
            BigDecimal sousTotal = net.subtract(frais).subtract(c.fraisReservation()).max(BigDecimal.ZERO);
            long id = factures.creer(commandeId, null, genererNumero(), sousTotal, BigDecimal.ZERO, frais,
                    net);
            factures.fraisReservation(id, c.fraisReservation());
            return factures.lockById(id).orElseThrow();
        });
    }

    /**
     * Réagit à l'annulation d'une commande : passe une facture EMISE non payée à ANNULEE.
     * Si un paiement a déjà été reçu, l'erreur remonte et annule la transaction de commande
     * afin de préserver la cohérence financière (remboursement préalable requis).
     */
    public void annulerPourCommande(CommandeAnnuleeEvent e) {
        db.runInTransaction(() -> {
            var opt = factures.lockByCommandeId(e.commandeId());
            if (opt.isEmpty()) {
                return;
            }
            Facture f = opt.get();
            if (f.statut() == StatutFacture.ANNULEE || f.statut() == StatutFacture.REMBOURSEE) {
                return;
            }
            if (f.statut() == StatutFacture.PAYEE
                    || f.statut() == StatutFacture.PARTIELLEMENT_PAYEE
                    || f.montantPaye().compareTo(BigDecimal.ZERO) > 0) {
                throw new BusinessException(
                        "Impossible d'annuler cette commande : la facture " + f.numeroFacture()
                                + " a déjà reçu un paiement (" + f.montantPaye().toPlainString()
                                + " MAD). Un responsable doit d'abord effectuer le remboursement.");
            }
            factures.changerStatut(f.id(), StatutFacture.ANNULEE);
        });
    }

    public FactureDetailDto appliquerPromotion(long factureId, String codePromo, AuthUser auteur) {
        long commandeId = factures.findById(factureId)
                .orElseThrow(() -> new NotFoundException("Facture introuvable")).commandeId();
        return db.inTransaction(() -> {
            Commande c = commandes.lockById(commandeId)
                    .orElseThrow(() -> new NotFoundException("Commande introuvable"));
            if (c.statut() == StatutCommande.TERMINEE || c.statut() == StatutCommande.ANNULEE
                    || c.statut() == StatutCommande.LIVREE || c.statut() == StatutCommande.EN_LIVRAISON)
                throw new BusinessException("Promotion impossible à ce stade de la commande");
            Facture f = factures.lockById(factureId)
                    .orElseThrow(() -> new NotFoundException("Facture introuvable"));
            if (f.statut() != StatutFacture.EMISE) {
                throw new BusinessException("Promotion applicable uniquement sur une facture EMISE");
            }

            PromoInfo promo = codePromo == null ? null : chargerPromoValide(codePromo.trim());
            BigDecimal remise = promo == null ? BigDecimal.ZERO : f.sousTotal()
                    .multiply(promo.pourcentage())
                    .divide(CENT, 2, RoundingMode.HALF_UP);
            BigDecimal net = f.sousTotal().subtract(remise).add(f.fraisLivraison()).add(f.fraisReservation())
                    .max(BigDecimal.ZERO)
                    .setScale(2, RoundingMode.HALF_UP);

            factures.appliquerPromotion(factureId, promo == null ? null : promo.id(), remise, net);
            db.withConnection(conn -> {
                try (var ps = conn.prepareStatement("UPDATE commande SET montant_total = ? WHERE id = ?")) {
                    ps.setBigDecimal(1, net);
                    ps.setLong(2, commandeId);
                    ps.executeUpdate();
                }
                return null;
            });
            new JournalService(new JournalDao(db)).enregistrer(auteur.id(), "CAISSE_PROMOTION",
                    "Facture " + f.numeroFacture() + " | Code " + codePromo + " | Net " + net.toPlainString() + " MAD");
            return getById(factureId);
        });
    }

    private FactureDetailDto detail(Facture f) {
        Commande c = commandes.findById(f.commandeId()).orElse(null);
        return FactureDetailDto.of(
                f,
                paiements.findByFactureId(f.id()),
                c == null ? null : c.numeroUnique(),
                c == null ? null : c.modeConsommation().name(),
                c == null ? null : c.statut().name()
        );
    }

    private record PromoInfo(long id, BigDecimal pourcentage) {}

    private PromoInfo chargerPromoValide(String code) {
        return db.withConnection(c -> {
            String sql = """
                    SELECT p.id, p.pourcentage_remise
                    FROM promotion p
                    WHERE p.code = ?
                      AND p.code NOT LIKE ?
                      AND NOT EXISTS (
                          SELECT 1 FROM produit_promotion pp WHERE pp.promotion_id = p.id
                      )
                      AND p.active = TRUE AND p.supprimee=FALSE
                      AND p.debut <= CURRENT_TIMESTAMP
                      AND (p.fin IS NULL OR p.fin >= CURRENT_TIMESTAMP)
                    FOR UPDATE
                    """;
            try (var ps = c.prepareStatement(sql)) {
                ps.setString(1, code);
                ps.setString(2, PromotionProduitDao.CODE_PREFIX + "%");
                try (var rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new BusinessException("Code promotion invalide, expiré ou réservé à un produit");
                    }
                    return new PromoInfo(rs.getLong("id"), rs.getBigDecimal("pourcentage_remise"));
                }
            }
        });
    }

    private static String genererNumero() {
        String horodatage = LocalDateTime.now().format(FORMAT_NUM);
        String suffixe = UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
        return "FAC-" + horodatage + "-" + suffixe;
    }
}
