package com.restaurant.facturation.service;

import com.restaurant.commande.event.CommandeCreeeEvent;
import com.restaurant.core.Database;
import com.restaurant.core.PageResult;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.facturation.dao.FactureDao;
import com.restaurant.facturation.dao.PaiementDao;
import com.restaurant.facturation.dto.FactureDetailDto;
import com.restaurant.facturation.model.Facture;
import com.restaurant.facturation.model.StatutFacture;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.UUID;

public class FactureService {
    private static final DateTimeFormatter FORMAT_NUM = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private final FactureDao factures;
    private final PaiementDao paiements;
    private final Database db;

    public FactureService(FactureDao factures, PaiementDao paiements, Database db) {
        this.factures = factures;
        this.paiements = paiements;
        this.db = db;
    }

    public FactureDetailDto getById(long id) {
        Facture f = factures.findById(id)
                .orElseThrow(() -> new NotFoundException("Facture introuvable"));
        return FactureDetailDto.of(f, paiements.findByFactureId(id));
    }

    public FactureDetailDto getByCommandeId(long commandeId) {
        Facture f = factures.findByCommandeId(commandeId)
                .orElseThrow(() -> new NotFoundException("Facture introuvable pour cette commande"));
        return FactureDetailDto.of(f, paiements.findByFactureId(f.id()));
    }

    public PageResult<Facture> lister(StatutFacture statut, LocalDate debut, LocalDate fin, int page, int taille) {
        var elements = factures.lister(statut, debut, fin, taille, (page - 1) * taille);
        return new PageResult<>(elements, page, taille, factures.compter(statut, debut, fin));
    }

    public void genererPourCommande(CommandeCreeeEvent e) {
        db.inTransaction(() -> {
            if (factures.findByCommandeId(e.commandeId()).isPresent()) {
                return null;
            }
            BigDecimal sousTotal = e.lignes().stream()
                    .map(l -> l.prixUnitaireApplique().multiply(BigDecimal.valueOf(l.quantite())))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal net = e.montantTotal();
            BigDecimal frais = net.subtract(sousTotal).max(BigDecimal.ZERO);

            factures.creer(
                    e.commandeId(), null, genererNumero(),
                    sousTotal, BigDecimal.ZERO, frais, net
            );
            return null;
        });
    }

    public FactureDetailDto appliquerPromotion(long factureId, String codePromo) {
        return db.inTransaction(() -> {
            Facture f = factures.lockById(factureId)
                    .orElseThrow(() -> new NotFoundException("Facture introuvable"));
            if (f.statut() != StatutFacture.EMISE) {
                throw new BusinessException("Promotion applicable uniquement sur une facture EMISE");
            }

            PromoInfo promo = chargerPromoValide(codePromo.trim());
            BigDecimal remise = f.sousTotal()
                    .multiply(BigDecimal.valueOf(promo.pourcentage() / 100.0))
                    .setScale(2, RoundingMode.HALF_UP);
            BigDecimal net = f.sousTotal().subtract(remise).add(f.fraisLivraison()).max(BigDecimal.ZERO);

            factures.appliquerPromotion(factureId, promo.id(), remise, net);
            return getById(factureId);
        });
    }

    private record PromoInfo(long id, double pourcentage) {}

    private PromoInfo chargerPromoValide(String code) {
        return db.withConnection(c -> {
            String sql = """
                    SELECT id, pourcentage_remise
                    FROM promotion
                    WHERE code = ? AND active = TRUE
                      AND debut <= NOW() AND (fin IS NULL OR fin >= NOW())
                    """;
            try (var ps = c.prepareStatement(sql)) {
                ps.setString(1, code);
                try (var rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new BusinessException("Code promotion invalide ou expiré");
                    }
                    return new PromoInfo(rs.getLong("id"), rs.getDouble("pourcentage_remise"));
                }
            } catch (SQLException e) {
                throw new RuntimeException(e);
            }
        });
    }

    private static String genererNumero() {
        String horodatage = LocalDateTime.now().format(FORMAT_NUM);
        String suffixe = UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
        return "FAC-" + horodatage + "-" + suffixe;
    }
}
