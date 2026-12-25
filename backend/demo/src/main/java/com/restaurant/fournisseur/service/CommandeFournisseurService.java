package com.restaurant.fournisseur.service;

import com.restaurant.core.Database;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.fournisseur.dao.CommandeFournisseurRepository;
import com.restaurant.fournisseur.dao.LigneCommandeFournisseurRepository;
import com.restaurant.fournisseur.dto.CommandeFournisseurDto;
import com.restaurant.fournisseur.dto.CommandeFournisseurRequest;
import com.restaurant.fournisseur.dto.ReceptionLigne;
import com.restaurant.fournisseur.dto.ReceptionRequest;
import com.restaurant.fournisseur.dto.SuggestionDto;
import com.restaurant.fournisseur.model.CommandeFournisseur;
import com.restaurant.fournisseur.model.Fournisseur;
import com.restaurant.fournisseur.model.LigneCommandeFournisseur;
import com.restaurant.fournisseur.model.StatutCommandeFournisseur;
import com.restaurant.stock.model.NouveauLot;
import com.restaurant.stock.service.StockService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

public class CommandeFournisseurService {
    private final CommandeFournisseurRepository commandes;
    private final LigneCommandeFournisseurRepository lignes;
    private final FournisseurService fournisseurs;
    private final StockService stock;
    private final Database db;

    public CommandeFournisseurService(CommandeFournisseurRepository commandes, LigneCommandeFournisseurRepository lignes,
                                      FournisseurService fournisseurs, StockService stock, Database db) {
        this.commandes = commandes; this.lignes = lignes; this.fournisseurs = fournisseurs; this.stock = stock; this.db = db;
    }
    public List<CommandeFournisseur> lister(StatutCommandeFournisseur statut, Long fournisseurId) { return commandes.lister(statut, fournisseurId); }

    public CommandeFournisseurDto detail(long id) {
        CommandeFournisseur c = commandes.findById(id).orElseThrow(() -> new NotFoundException("Commande fournisseur introuvable"));
        return CommandeFournisseurDto.from(c, lignes.parCommande(id));
    }
    /** Ingrédients sous le seuil minimal, avec une quantité pour revenir à deux fois le seuil. */
    public List<SuggestionDto> suggerer() {
        return stock.alertes().stream()
                .map(i -> new SuggestionDto(i.id(), i.designation(), i.unite(),
                        i.seuilMinimal().multiply(BigDecimal.valueOf(2)).subtract(i.quantiteDisponible())))
                .filter(s -> s.quantiteSuggeree().signum() > 0).toList();
    }
    public CommandeFournisseurDto creer(CommandeFournisseurRequest r) {
        return db.inTransaction(() -> {
            Fournisseur f = fournisseurs.getById(r.fournisseurId());
            r.lignes().forEach(l -> stock.getIngredient(l.ingredientId()));
            BigDecimal total = r.lignes().stream().map(l -> l.quantite().multiply(l.prixUnitaire())).reduce(BigDecimal.ZERO, BigDecimal::add);
            LocalDate prevue = r.dateLivraisonPrevue() != null ? r.dateLivraisonPrevue() : LocalDate.now().plusDays(f.delaiLivraisonJours());
            long id = commandes.creer(new CommandeFournisseur(0, f.id(), commandes.prochaineReference(), LocalDate.now(), prevue,
                    StatutCommandeFournisseur.BROUILLON, total));
            r.lignes().forEach(l -> lignes.creer(new LigneCommandeFournisseur(0, id, l.ingredientId(), l.quantite(), BigDecimal.ZERO, l.prixUnitaire())));
            return detail(id);
        });
    }
    /** Envoi ou annulation seulement : les statuts de réception sont calculés par receptionner(). */
    public CommandeFournisseurDto changerStatut(long id, StatutCommandeFournisseur cible) {
        if (cible != StatutCommandeFournisseur.ENVOYEE && cible != StatutCommandeFournisseur.ANNULEE)
            throw new BusinessException("Seuls l'envoi et l'annulation sont possibles ici");
        return db.inTransaction(() -> {
            CommandeFournisseur c = commandes.lockById(id).orElseThrow(() -> new NotFoundException("Commande fournisseur introuvable"));
            commandes.mettreAJour(c.changerStatut(cible));
            return detail(id);
        });
    }
    public CommandeFournisseurDto receptionner(long id, ReceptionRequest req) {
        return db.inTransaction(() -> {
            CommandeFournisseur c = commandes.lockById(id).orElseThrow(() -> new NotFoundException("Commande fournisseur introuvable"));
            if (!c.statut().peutRecevoir()) throw new BusinessException("Cette commande ne peut pas être réceptionnée");
            Map<Long, LigneCommandeFournisseur> parId = lignes.parCommande(id).stream()
                    .collect(Collectors.toMap(LigneCommandeFournisseur::id, l -> l));
            for (ReceptionLigne rl : req.lignes()) {
                LigneCommandeFournisseur l = parId.get(rl.ligneId());
                if (l == null) throw new NotFoundException("Ligne introuvable : " + rl.ligneId());
                if (rl.quantiteRecue().signum() == 0) continue;
                BigDecimal cumul = l.quantiteRecue().add(rl.quantiteRecue());
                if (cumul.compareTo(l.quantiteCommandee()) > 0) throw new BusinessException("Quantité reçue supérieure à la quantité commandée");
                stock.enregistrerEntree(new NouveauLot(l.ingredientId(), rl.numeroLot(), rl.quantiteRecue(), LocalDate.now(),
                        rl.datePeremption(), c.fournisseurId(), l.prixUnitaireAchat(), c.id()));
                lignes.changerQuantiteRecue(l.id(), cumul);
            }
            boolean complete = lignes.parCommande(id).stream().allMatch(l -> l.quantiteRecue().compareTo(l.quantiteCommandee()) >= 0);
            commandes.mettreAJour(c.changerStatut(complete ? StatutCommandeFournisseur.RECUE : StatutCommandeFournisseur.PARTIELLEMENT_RECUE));
            return detail(id);
        });
    }
}
