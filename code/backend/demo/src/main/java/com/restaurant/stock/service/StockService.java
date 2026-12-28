package com.restaurant.stock.service;

import com.restaurant.core.Database;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.personnel.service.JournalService;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.stock.dao.IngredientRepository;
import com.restaurant.stock.dao.LotRepository;
import com.restaurant.stock.dao.MouvementRepository;
import com.restaurant.stock.dto.AjustementRequest;
import com.restaurant.stock.dto.IngredientRequest;
import com.restaurant.stock.dto.PerteRequest;
import com.restaurant.stock.model.Ingredient;
import com.restaurant.stock.model.LotIngredient;
import com.restaurant.stock.model.MouvementStock;
import com.restaurant.stock.model.NouveauLot;
import com.restaurant.stock.model.TypeMouvementStock;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/** Gère les opérations métier sur les ingrédients, les lots et les stocks. */
public class StockService {
    private final IngredientRepository ingredients;
    private final LotRepository lots;
    private final MouvementRepository mouvements;
    private final BesoinsIngredients besoins;
    private final Database db;
    private final JournalService journal;

    public StockService(IngredientRepository ingredients, LotRepository lots, MouvementRepository mouvements,
            BesoinsIngredients besoins, Database db, JournalService journal) {
        this.ingredients = ingredients;
        this.lots = lots;
        this.mouvements = mouvements;
        this.besoins = besoins;
        this.db = db;
        this.journal = journal;
    }

    public Ingredient getIngredient(long id) {
        return ingredients.findById(id).orElseThrow(() -> new NotFoundException("Ingrédient introuvable"));
    }

    public List<Ingredient> listerIngredients() {
        return ingredients.findAll();
    }

    public List<Ingredient> alertes() {
        return ingredients.sousSeuil();
    }

    public Ingredient creerIngredient(IngredientRequest r) {
        return db.inTransaction(() -> getIngredient(ingredients.creer(r)));
    }

    public Ingredient modifierIngredient(long id, IngredientRequest r) {
        return db.inTransaction(() -> {
            getIngredient(id);
            ingredients.modifier(id, r);
            return getIngredient(id);
        });
    }

    public List<LotIngredient> lots(Long ingredientId) {
        return lots.lister(ingredientId);
    }

    public List<LotIngredient> lotsProchePeremption(int jours) {
        return lots.procheOuPerimes(LocalDate.now().plusDays(jours));
    }

    public List<MouvementStock> mouvements(Long ingredientId, TypeMouvementStock type, LocalDate debut, LocalDate fin) {
        return mouvements.chercher(ingredientId, type, debut, fin);
    }

    /** Contrat utilisé par le catalogue : la recette peut-elle être réalisée avec le stock actuel ? */
    public boolean estDisponible(long produitId) {
        return besoins.besoinsPourProduit(produitId).entrySet().stream()
                .allMatch(e -> getIngredient(e.getKey()).quantiteDisponible().compareTo(e.getValue()) >= 0);
    }

    /** Appelé au démarrage de la préparation d’une ligne. Une rupture annule la transaction. */
    public void consommerPourLigne(long ligneId, long commandeId, long employeId) {
        db.runInTransaction(() -> besoins.besoinsPourLigne(ligneId).forEach((ingredientId, quantite) ->
            prelever(ingredientId, quantite, false, TypeMouvementStock.SORTIE_CONSOMMATION, "Ligne " + ligneId,
                employeId, commandeId, ligneId, null)));
    }

    public void consommerPourCommande(long commandeId) {
        db.runInTransaction(() -> besoins.besoinsPourCommande(commandeId).forEach((ingredientId, quantite) ->
                prelever(ingredientId, quantite, false, TypeMouvementStock.SORTIE_CONSOMMATION, "Commande " + commandeId,
                null, commandeId)));
    }

    /** Contrat utilisé par le module fournisseur. */
    public LotIngredient enregistrerEntree(NouveauLot n) {
        return db.inTransaction(() -> {
            getIngredient(n.ingredientId());
            LotIngredient lot = creerLot(n);
            mouvements.creer(new MouvementStock(0, n.ingredientId(), lot.id(), TypeMouvementStock.ENTREE,
                    n.quantite(),
                    "Entrée de stock", LocalDateTime.now(), null, null, n.commandeFournisseurId()));
            return lot;
        });
    }

    public Ingredient declarerPerte(PerteRequest r, long employeId) {
        r.validate();
        return db.inTransaction(() -> {
            getIngredient(r.ingredientId());
            if ("PEREMPTION".equals(r.categorieOuAutre()))
                throw new ValidationException("Utilisez le retrait de lot périmé, réservé au responsable");
            LotIngredient lot = lots.lockById(r.lotId()).filter(l -> l.ingredientId() == r.ingredientId())
                    .orElseThrow(() -> new NotFoundException("Lot introuvable pour cet ingrédient"));
            if (lot.estPerime(LocalDate.now()))
                throw new BusinessException("Lot périmé : le responsable doit confirmer son retrait");
            if (r.quantiteAttendue() != null && lot.quantiteRestante().compareTo(r.quantiteAttendue()) != 0)
                throw new BusinessException("La quantité du lot a changé. Actualisez avant de confirmer");
            if (lot.quantiteRestante().compareTo(r.quantite()) < 0)
                throw new BusinessException("Quantité supérieure au reste du lot");
            lots.changerQuantite(lot.id(), lot.quantiteRestante().subtract(r.quantite()));
            mouvements.creer(new MouvementStock(0, lot.ingredientId(), lot.id(), TypeMouvementStock.SORTIE_PERTE,
                    r.quantite().negate(), r.motif().trim(), LocalDateTime.now(), employeId, null, null),
                    null, r.categorieOuAutre());
            journal.enregistrer(employeId, "STOCK_PERTE", "Ingrédient #" + r.ingredientId() + ", lot " + r.lotId()
                    + ", quantité " + r.quantite() + ", catégorie " + r.categorieOuAutre());
            return getIngredient(r.ingredientId());
        });
    }

    /** Le responsable a physiquement retiré la totalité de ce lot. Aucun second débit en cas de répétition. */
    public Ingredient retirerPerime(long lotId, BigDecimal quantiteAttendue, long employeId) {
        if (quantiteAttendue == null || quantiteAttendue.signum() <= 0)
            throw new ValidationException("Quantité du lot obligatoire");
        return db.inTransaction(() -> {
            LotIngredient lot = lots.lockById(lotId).orElseThrow(() -> new NotFoundException("Lot introuvable"));
            if (!lot.estPerime(LocalDate.now())) throw new BusinessException("Ce lot n’est pas périmé");
            if (lot.quantiteRestante().signum() == 0) throw new BusinessException("Lot déjà retiré ou épuisé");
            if (lot.quantiteRestante().compareTo(quantiteAttendue) != 0)
                throw new BusinessException("La quantité du lot a changé. Actualisez avant de confirmer");
            lots.changerQuantite(lotId, BigDecimal.ZERO);
            long mouvementId = mouvements.creer(new MouvementStock(0, lot.ingredientId(), lotId,
                    TypeMouvementStock.SORTIE_PEREMPTION, lot.quantiteRestante().negate(), "Retrait physique du lot périmé",
                    LocalDateTime.now(), employeId, null, null), null, "PEREMPTION");
            journal.enregistrer(employeId, "STOCK_RETRAIT_PEREMPTION", "Lot " + lot.numeroLot()
                    + " (#" + lotId + "), quantité " + lot.quantiteRestante() + ", mouvement #" + mouvementId);
            return getIngredient(lot.ingredientId());
        });
    }

    /** Inventaire : aligne le stock utilisable sur la quantité réellement comptée. */
    public Ingredient ajuster(AjustementRequest r, long employeId) {
        return db.inTransaction(() -> {
            BigDecimal ecart = r.quantiteReelle().subtract(getIngredient(r.ingredientId()).quantiteDisponible());
            if (ecart.signum() > 0) {
                LotIngredient lot = creerLot(new NouveauLot(r.ingredientId(),
                        "AJUST-" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss")),
                        ecart,
                        LocalDate.now(), null, null, null, null));
                mouvements.creer(new MouvementStock(0, r.ingredientId(), lot.id(), TypeMouvementStock.AJUSTEMENT,
                        ecart,
                        r.motif(), LocalDateTime.now(), employeId, null, null));
            } else if (ecart.signum() < 0) {
                prelever(r.ingredientId(), ecart.negate(), false, TypeMouvementStock.AJUSTEMENT, r.motif(),
                        employeId, null, null, "ECART_INVENTAIRE");
            }
            journal.enregistrer(employeId, "STOCK_AJUSTEMENT", "Ingrédient #" + r.ingredientId() + ", écart " + ecart);
            return getIngredient(r.ingredientId());
        });
    }

    /** Tâche quotidienne : signale les lots périmés ou qui le seront sous 3 jours. */
    public void controlerPeremption() {
        LocalDate aujourdhui = LocalDate.now();
        List<LotIngredient> concernes = lots.procheOuPerimes(aujourdhui.plusDays(3));
        long perimes = concernes.stream().filter(l -> l.estPerime(aujourdhui)).count();
        System.out.println("[STOCK] " + perimes + " lot(s) périmé(s), " + (concernes.size() - perimes) + " proche(s) de la péremption");
    }

    private LotIngredient creerLot(NouveauLot n) {
        long id = lots.creer(new LotIngredient(0, n.ingredientId(), n.numeroLot(), n.quantite(), n.quantite(),
                n.dateReception(), n.datePeremption(), n.fournisseurId(), n.prixUnitaireAchat()));
        return lots.findById(id).orElseThrow();
    }

    private static TypeMouvementStock typePerte(LotIngredient lot) {
        return lot.estPerime(LocalDate.now()) ? TypeMouvementStock.SORTIE_PEREMPTION : TypeMouvementStock.SORTIE_PERTE;
    }

    /** Prélève par lot, péremption la plus proche d'abord. type null : perte ou péremption selon le lot. */
    private void prelever(long ingredientId, BigDecimal quantite, boolean inclurePerimes, TypeMouvementStock type,
            String motif, Long employeId, Long commandeId) {
        prelever(ingredientId, quantite, inclurePerimes, type, motif, employeId, commandeId, null, null);
    }

    private void prelever(long ingredientId, BigDecimal quantite, boolean inclurePerimes, TypeMouvementStock type,
            String motif, Long employeId, Long commandeId, Long ligneId, String categorie) {
        BigDecimal reste = quantite;
        for (LotIngredient lot : lots.consommables(ingredientId, inclurePerimes)) {
            if (reste.signum() == 0) break;
            BigDecimal pris = lot.quantiteRestante().min(reste);
            lots.changerQuantite(lot.id(), lot.quantiteRestante().subtract(pris));
            mouvements.creer(new MouvementStock(0, ingredientId, lot.id(), type != null ? type : typePerte(lot),
                    pris.negate(),
                    motif, LocalDateTime.now(), employeId, commandeId, null), ligneId, categorie);
            reste = reste.subtract(pris);
        }
        if (reste.signum() > 0) throw new BusinessException("Stock insuffisant : " + getIngredient(ingredientId).designation());
    }
}
