package com.restaurant.fournisseur.service;

import com.restaurant.core.Database;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.core.exception.ValidationException;
import com.restaurant.fournisseur.dao.CommandeFournisseurRepository;
import com.restaurant.fournisseur.dao.InvitationFournisseurDao;
import com.restaurant.fournisseur.dao.LigneCommandeFournisseurRepository;
import com.restaurant.fournisseur.dto.*;
import com.restaurant.fournisseur.model.*;
import com.restaurant.fournisseur.model.InvitationFournisseur.Decision;
import com.restaurant.stock.model.NouveauLot;
import com.restaurant.stock.service.StockService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Orchestre les commandes d’approvisionnement et les réceptions. */
public class CommandeFournisseurService {
    private final CommandeFournisseurRepository commandes;
    private final LigneCommandeFournisseurRepository lignes;
    private final FournisseurService fournisseurs;
    private final StockService stock;
    private final Database db;
    private final InvitationFournisseurDao invitations;

    public CommandeFournisseurService(CommandeFournisseurRepository commandes, LigneCommandeFournisseurRepository lignes,
            FournisseurService fournisseurs, StockService stock, Database db,
            InvitationFournisseurDao invitations) {
        this.commandes = commandes;
        this.lignes = lignes;
        this.fournisseurs = fournisseurs;
        this.stock = stock;
        this.db = db;
        this.invitations = invitations;
    }

    public List<CommandeFournisseurDto> lister(StatutCommandeFournisseur statut, Long fournisseurId) {
        return db.inTransaction(() -> commandes.lister(statut, fournisseurId).stream()
                .map(c -> CommandeFournisseurDto.from(c, List.of(), invitation(c.id()))).toList());
    }

    private InvitationDto invitation(long id) {
        return invitations.parCommande(id).map(InvitationDto::from).orElse(null);
    }

    public CommandeFournisseurDto detail(long id) {
        CommandeFournisseur c = commandes.findById(id).orElseThrow(() -> new NotFoundException("Commande fournisseur introuvable"));
        return CommandeFournisseurDto.from(c, lignes.parCommande(id), invitation(id));
    }

    public List<SuggestionDto> suggerer() {
        return stock.alertes().stream()
                .map(i -> new SuggestionDto(i.id(), i.designation(), i.unite(),
                        i.seuilMinimal().multiply(BigDecimal.valueOf(2)).subtract(i.quantiteDisponible())))
                .filter(s -> s.quantiteSuggeree().signum() > 0).toList();
    }

    public CommandeFournisseurDto creer(CommandeFournisseurRequest r) {
        r.validate();
        return db.inTransaction(() -> {
            Fournisseur f = fournisseurs.getById(r.fournisseurId());
            r.lignes().forEach(l -> stock.getIngredient(l.ingredientId()));
            BigDecimal total = r.lignes().stream().map(l -> l.quantite().multiply(l.prixUnitaire()).setScale(2,
                    RoundingMode.HALF_UP))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            if (total.compareTo(new BigDecimal("9999999999.99")) > 0) throw new ValidationException("Montant total trop élevé");
            LocalDate prevue = r.dateLivraisonPrevue() != null ? r.dateLivraisonPrevue() : LocalDate.now().plusDays(f.delaiLivraisonJours());
            long id = commandes.creer(new CommandeFournisseur(0, f.id(), commandes.prochaineReference(), LocalDate.now(),
                    prevue,
                    StatutCommandeFournisseur.BROUILLON, total));
            r.lignes().forEach(l -> lignes.creer(new LigneCommandeFournisseur(0, id, l.ingredientId(), l.quantite(),
                    BigDecimal.ZERO, l.prixUnitaire())));
            return detail(id);
        });
    }

    /** Le statut ENVOYEE manuel reste disponible pour les demandes confirmées hors ligne (téléphone). */
    public CommandeFournisseurDto changerStatut(long id, StatutCommandeFournisseur cible) {
        if (cible != StatutCommandeFournisseur.ENVOYEE && cible != StatutCommandeFournisseur.ANNULEE)
            throw new BusinessException("Seuls l'envoi manuel et l'annulation sont possibles ici");
        return db.inTransaction(() -> {
            CommandeFournisseur c = commandes.lockById(id).orElseThrow(() -> new NotFoundException("Commande fournisseur introuvable"));
            commandes.mettreAJour(c.changerStatut(cible));
            return detail(id);
        });
    }

    public CommandeFournisseurDto receptionner(long id, ReceptionRequest req) {
        req.validate();
        return db.inTransaction(() -> {
            CommandeFournisseur c = commandes.lockById(id).orElseThrow(() -> new NotFoundException("Commande fournisseur introuvable"));
            if (!c.statut().peutRecevoir()) throw new BusinessException("Cette commande ne peut pas être réceptionnée");
            if (invitations.verrouiller(id).filter(i -> i.decision() != Decision.ACCEPTEE).isPresent())
                throw new BusinessException("Le fournisseur doit accepter le bon avant réception");
            Map<Long, LigneCommandeFournisseur> parId = lignes.parCommande(id).stream()
                    .collect(Collectors.toMap(LigneCommandeFournisseur::id, l -> l));
            for (ReceptionLigne rl : req.lignes()) {
                LigneCommandeFournisseur l = parId.get(rl.ligneId());
                if (l == null) throw new NotFoundException("Ligne introuvable : " + rl.ligneId());
                if (rl.quantiteRecue().signum() == 0) continue;
                BigDecimal cumul = l.quantiteRecue().add(rl.quantiteRecue());
                if (cumul.compareTo(l.quantiteCommandee()) > 0) throw new BusinessException("Quantité reçue supérieure à la quantité commandée");
                stock.enregistrerEntree(new NouveauLot(l.ingredientId(), rl.numeroLot().strip(), rl.quantiteRecue(),
                        LocalDate.now(),
                        rl.datePeremption(), c.fournisseurId(), l.prixUnitaireAchat(), c.id()));
                lignes.changerQuantiteRecue(l.id(), cumul);
            }
            boolean complete = lignes.parCommande(id).stream().allMatch(l -> l.quantiteRecue().compareTo(l.quantiteCommandee()) >= 0);
            commandes.mettreAJour(c.changerStatut(complete ? StatutCommandeFournisseur.RECUE : StatutCommandeFournisseur.PARTIELLEMENT_RECUE));
            return detail(id);
        });
    }
}
