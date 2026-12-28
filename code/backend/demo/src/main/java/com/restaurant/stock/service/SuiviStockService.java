package com.restaurant.stock.service;

import com.restaurant.core.Database;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.personnel.service.JournalService;
import com.restaurant.stock.dao.SuiviStockDao;
import com.restaurant.stock.dto.SuiviStockDtos.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Fournit le suivi des mouvements et des niveaux de stock. */
public final class SuiviStockService {
    private static final Set<String> CATEGORIES = Set.of("SALAIRES", "LOYER", "ENERGIE", "EAU", "ENTRETIEN",
            "TRANSPORT", "TELECOMMUNICATIONS", "AUTRE");
    private final Database db;
    private final SuiviStockDao dao;
    private final StockService stock;
    private final JournalService journal;

    public SuiviStockService(Database db, SuiviStockDao dao, StockService stock, JournalService journal) {
        this.db = db;
        this.dao = dao;
        this.stock = stock;
        this.journal = journal;
    }

    public List<Lot> lots() {
        return dao.lotsActifs(LocalDate.now());
    }

    public EtatControle etat() {
        LocalDate date = LocalDate.now();
        return db.inTransaction(() -> {
            var lots = dao.lotsActifs(date);
            return new EtatControle(date, dao.controle(date, false).orElse(null),
                    lots.stream().filter(l -> "PERIME".equals(l.etat())).count(),
                    lots.stream().filter(l -> "PROCHE".equals(l.etat())).count());
        });
    }

    public Controle confirmer(ConfirmationControle q, long employe) {
        if (!Boolean.TRUE.equals(q.fefoConfirme())) throw new ValidationException("Confirmez le rangement FEFO physique");
        if (q.observation() != null && q.observation().length()>500) throw new ValidationException("Observation trop longue");
        LocalDate date = LocalDate.now();
        return db.inTransaction(() -> {
            var existant = dao.controle(date, true);
            if (existant.isPresent()) return existant.get();
            if (!dao.perimesVerrouilles(date).isEmpty()) throw new BusinessException("Retirez d’abord les lots périmés");
            dao.creerControle(date, employe, q.observation());
            journal.enregistrer(employe, "STOCK_CONTROLE_QUOTIDIEN", "Contrôle physique FEFO confirmé le "+date);
            return dao.controle(date, false).orElseThrow();
        });
    }

    public void retirer(long id, Retrait q, long employe) {
        stock.retirerPerime(id, q.quantiteAttendue(), employe);
    }

    private static void periode(LocalDate debut, LocalDate fin) {
        if (debut == null || fin == null || debut.isAfter(fin) || ChronoUnit.DAYS.between(debut, fin)>1095
                || debut.isBefore(LocalDate.of(1900, 1, 1)) || fin.isAfter(LocalDate.of(9998, 12, 31)))
            throw new ValidationException("Période invalide (3 ans maximum)");
    }

    public List<Controle> controles(LocalDate d, LocalDate f) {
        periode(d, f);
        return dao.controles(d, f);
    }

    public List<Perte> pertes(LocalDate d, LocalDate f) {
        periode(d, f);
        return dao.pertes(d, f);
    }

    public List<Prelevement> prelevements(long ligneId) {
        if (ligneId <= 0) throw new ValidationException("Ligne invalide");
        return dao.prelevements(ligneId);
    }

    public List<Charge> charges(LocalDate d, LocalDate f) {
        periode(d, f);
        return dao.charges(d, f);
    }

    public Charge creerCharge(NouvelleCharge q, long employe) {
        String ref;
        try {
            ref = UUID.fromString(q.reference()).toString();
        }
        catch (RuntimeException e) {
            throw new ValidationException("Référence de saisie invalide");
        }
        if (q.date() == null || q.date().isAfter(LocalDate.now()) || q.date().isBefore(LocalDate.of(1900,
                1, 1))
                || q.categorie() == null || !CATEGORIES.contains(q.categorie()) || q.libelle() == null || q.libelle().isBlank()
                || q.libelle().length()>255 || q.montant() == null || q.montant().signum() <= 0
                || q.montant().scale()>2 || q.montant().compareTo(new BigDecimal("1000000000000")) >= 0)
            throw new ValidationException("Date, catégorie, libellé et montant positif (2 décimales maximum) obligatoires");
        var req = new NouvelleCharge(ref, q.date(), q.categorie(), q.libelle().trim(), q.montant());
        return db.inTransaction(() -> {
            var existant = dao.chargeReference(ref);
            if (existant.isPresent()) {
                Charge c = existant.get();
                if (!c.date().equals(req.date()) || !c.categorie().equals(req.categorie())
                        || !c.libelle().equals(req.libelle()) || c.montant().compareTo(req.montant()) != 0)
                    throw new BusinessException("Référence déjà utilisée pour une autre charge");
                return c;
            }
            long id = dao.creerCharge(req, employe);
            journal.enregistrer(employe, "STOCK_CHARGE_ENREGISTREE", "Charge #"+id+" : "+req.montant()+" DH ("+req.categorie()+")");
            return dao.chargeId(id).orElseThrow();
        });
    }

    public Charge annulerCharge(long id, AnnulationCharge q, long employe) {
        if (q.motif() == null || q.motif().isBlank() || q.motif().length()>255)
            throw new ValidationException("Motif d’annulation obligatoire (255 caractères maximum)");
        return db.inTransaction(() -> {
            if (!dao.annulerCharge(id, employe, q.motif().trim()))
                throw new BusinessException("Charge introuvable ou déjà annulée");
            journal.enregistrer(employe, "STOCK_CHARGE_ANNULEE", "Charge #"+id+" : "+q.motif().trim());
            return dao.chargeId(id).orElseThrow(() -> new NotFoundException("Charge introuvable"));
        });
    }

    public void valoriserLot(long id, PrixLot q, long employe) {
        if (q.prixUnitaire() == null || q.prixUnitaire().signum() <= 0 || q.prixUnitaire().stripTrailingZeros().scale()>6
                || q.prixUnitaire().compareTo(new BigDecimal("99999999.99"))>0 || q.justificatif() == null
                || q.justificatif().isBlank() || q.justificatif().length()>255)
            throw new ValidationException("Prix d’achat positif, 6 décimales maximum et justificatif obligatoire");
        db.runInTransaction(() -> {
            if (!dao.valoriserLot(id, q.prixUnitaire()))
                throw new BusinessException("Lot introuvable ou prix d’achat déjà renseigné");
            journal.enregistrer(employe, "STOCK_VALORISATION_LOT", "Lot #"+id+" : "+q.prixUnitaire()+" DH/unité ; "+q.justificatif()
                    .trim());
        });
    }

    public Bilan bilan(LocalDate debut, LocalDate fin) {
        periode(debut, fin);
        return db.inTransaction(() -> calculerBilan(debut, fin));
    }

    private Bilan calculerBilan(LocalDate debut, LocalDate fin) {
        var map = new HashMap<String, SuiviStockDao.Montants>();
        dao.montants(debut, fin).forEach(m -> map.put(m.mois(), m));
        List<Mois> mois = new ArrayList<>();
        BigDecimal r = BigDecimal.ZERO, c = BigDecimal.ZERO, p = BigDecimal.ZERO, h = BigDecimal.ZERO;
        long inconnus = 0;
        for (YearMonth ym = YearMonth.from(debut);!ym.isAfter(YearMonth.from(fin));ym = ym.plusMonths(1)) {
            var m = map.getOrDefault(ym.toString(), new SuiviStockDao.Montants(ym.toString(), BigDecimal.ZERO,
                    BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, 0));
            BigDecimal resultat = m.recettes().subtract(m.consommation()).subtract(m.pertes()).subtract(m.charges());
            mois.add(new Mois(m.mois(), m.recettes(), m.consommation(), m.pertes(), m.charges(), m.inconnus(),
                    resultat, m.inconnus() == 0 ? resultat : null));
            r = r.add(m.recettes());
            c = c.add(m.consommation());
            p = p.add(m.pertes());
            h = h.add(m.charges());
            inconnus += m.inconnus();
        }
        BigDecimal resultat = r.subtract(c).subtract(p).subtract(h);
        return new Bilan(debut, fin, r, c, p, h, inconnus, resultat, inconnus == 0 ? resultat : null, mois,
                dao.prixManquants(debut, fin));
    }
}
