package com.restaurant.commande.service;

import com.restaurant.catalogue.service.CatalogueService;
import com.restaurant.commande.dao.CommandeDao;
import com.restaurant.commande.dao.HistoriqueCommandeDao;
import com.restaurant.commande.dao.LigneCommandeDao;
import com.restaurant.commande.dto.CommandeDetailDto;
import com.restaurant.commande.dto.CommandeRequest;
import com.restaurant.commande.dto.LigneCommandeRequest;
import com.restaurant.commande.dto.StatutCommandeRequest;
import com.restaurant.commande.event.CommandeAnnuleeEvent;
import com.restaurant.commande.event.CommandeCreeeEvent;
import com.restaurant.commande.event.CommandeStatutChangeEvent;
import com.restaurant.commande.model.Commande;
import com.restaurant.commande.model.LigneCommande;
import com.restaurant.commande.model.ModeConsommation;
import com.restaurant.commande.model.StatutCommande;
import com.restaurant.core.Database;
import com.restaurant.core.AuthUser;
import com.restaurant.core.Role;
import com.restaurant.core.exception.ForbiddenException;
import com.restaurant.livraison.dao.LivraisonDao;
import com.restaurant.livraison.model.StatutLivraison;
import com.restaurant.core.EventBus;
import com.restaurant.core.PageResult;
import com.restaurant.core.exception.BusinessException;
import com.restaurant.core.exception.NotFoundException;
import com.restaurant.core.exception.ValidationException;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.Map;
import java.util.TreeMap;

/** Orchestre les règles métier et les transitions du cycle de vie des commandes. */
public class CommandeService {
    private static final DateTimeFormatter FORMAT_NUMERO = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private final CommandeDao commandes;
    private final LigneCommandeDao lignes;
    private final HistoriqueCommandeDao historique;
    private final Database db;
    private final EventBus eventBus;
    private final CatalogueService catalogue;

    public CommandeService(
            CommandeDao commandes,
            LigneCommandeDao lignes,
            HistoriqueCommandeDao historique,
            Database db,
            EventBus eventBus,
            CatalogueService catalogue
    ) {
        this.commandes = commandes;
        this.lignes = lignes;
        this.historique = historique;
        this.db = db;
        this.eventBus = eventBus;
        this.catalogue = catalogue;
    }

    public CommandeDetailDto getById(long id) {
        Commande c = commandes.findById(id)
                .orElseThrow(() -> new NotFoundException("Commande introuvable"));
        return new CommandeDetailDto(c, lignes.findByCommandeId(id), historique.findByCommandeId(id));
    }

    public PageResult<Commande> lister(StatutCommande statut, ModeConsommation mode, int page, int taille) {
        var elements = commandes.lister(statut, mode, taille, (page - 1) * taille);
        return new PageResult<>(elements, page, taille, commandes.compter(statut, mode));
    }

    public PageResult<Commande> listerVisible(StatutCommande statut, ModeConsommation mode,
            int page, int taille, AuthUser auteur) {
        return listerVisible(statut, mode, page, taille, auteur, false);
    }

    public PageResult<Commande> listerVisible(StatutCommande statut, ModeConsommation mode,
            int page, int taille, AuthUser auteur, boolean actives) {
        return listerVisible(statut, mode, page, taille, auteur, actives, false);
    }

    public PageResult<Commande> listerVisible(StatutCommande statut, ModeConsommation mode,
            int page, int taille, AuthUser auteur, boolean actives, boolean ancienDabord) {
        return listerVisible(statut, mode, page, taille, auteur, actives, ancienDabord, null);
    }

    public PageResult<Commande> listerVisible(StatutCommande statut, ModeConsommation mode,
            int page, int taille, AuthUser auteur, boolean actives, boolean ancienDabord, String recherche) {
        return db.inTransaction(() -> commandes.listerVisible(statut, mode, auteur.id(), auteur.role(), page,
                taille, actives, ancienDabord, recherche));
    }

    public void verifierLecture(Commande c, AuthUser auteur) {
        boolean autorise = switch (auteur.role()) {
            case CLIENT -> java.util.Objects.equals(c.clientId(), auteur.id());
            case SERVEUR -> c.modeConsommation() == ModeConsommation.SUR_PLACE;
            case CUISINIER -> c.statut() != StatutCommande.EN_ATTENTE &&
                    (c.statut() != StatutCommande.ANNULEE || historique.findByCommandeId(c.id()).stream()
                            .anyMatch(h -> h.nouveauStatut() == StatutCommande.CONFIRMEE));
            case CAISSIER, RESPONSABLE -> true;
            case LIVREUR -> new LivraisonDao(db).findByCommandeId(c.id())
                    .filter(l -> java.util.Objects.equals(l.employeId(), auteur.id())).isPresent();
            default -> false;
        };
        if (!autorise) throw new NotFoundException("Commande introuvable");
    }

    public CommandeDetailDto getVisible(long id, AuthUser auteur) {
        var detail = getById(id);
        verifierLecture(detail.commande(), auteur);
        return detail;
    }

    public CommandeDetailDto creer(CommandeRequest r, Long employeId) {
        return creerAvecNumero(r, employeId, genererNumero());
    }

    // Utilisé aussi par la commande en ligne avec une référence de tentative unique.
    CommandeDetailDto creerAvecNumero(CommandeRequest r, Long employeId, String numeroUnique) {
        if (employeId == null && r.clientId() == null) {
            throw new ValidationException("Employé ou client obligatoire");
        }
        return db.inTransaction(() -> {
            if (!com.restaurant.core.RestaurantSettings.ouvert()) throw new BusinessException("Restaurant fermé (08:00 – 00:00)");
            var tarif = r.modeConsommation() == ModeConsommation.LIVRAISON ? new com.restaurant.core.RestaurantSettings(db)
                    .lire().fraisLivraison(): BigDecimal.ZERO;
            if (employeId == null && r.modeConsommation() == ModeConsommation.LIVRAISON && tarif.compareTo(r.fraisLivraisonOuZero()) != 0) throw new BusinessException("Le tarif de livraison a changé. Actualisez le panier.");
            var normalise = new CommandeRequest(r.modeConsommation(), tarif, r.estimationPreparationMin(),
                    r.clientId(), r.tableId(), r.reservationId(), r.lignes());
            var liaison = com.restaurant.salle.service.CommandeSurPlace.preparer(db, normalise);
            verifierProduits(liaison.request());
            BigDecimal montantTotal = calculerTotal(liaison.request()).add(liaison.frais());

            long id = commandes.creer(numeroUnique, liaison.request(), montantTotal, employeId);
            db.withConnection(c -> {
                try (var p = c.prepareStatement("UPDATE commande SET frais_reservation=?,visite_table_id=? WHERE id=?")) {
                    p.setBigDecimal(1, liaison.frais());
                    p.setObject(2, liaison.visiteId());
                    p.setLong(3, id);
                    p.executeUpdate();
                    return null;
                }
            });
            for (LigneCommandeRequest ligne : r.lignes()) {
                lignes.creer(id, ligne);
            }
            historique.creer(id, employeId, null, StatutCommande.EN_ATTENTE, "Création de la commande");

            Commande creee = commandes.findById(id).orElseThrow();
            List<LigneCommande> lignesCreees = lignes.findByCommandeId(id);

            eventBus.publish(new CommandeCreeeEvent(
                    id,
                    creee.numeroUnique(),
                    creee.modeConsommation(),
                    creee.clientId(),
                    creee.tableId(),
                    employeId,
                    creee.montantTotal(),
                    lignesCreees
            ));

            return new CommandeDetailDto(creee, lignesCreees, historique.findByCommandeId(id));
        });
    }

    public CommandeDetailDto changerStatutPersonnel(long id, StatutCommandeRequest r, AuthUser auteur) {
        return db.inTransaction(() -> {
            Commande c = commandes.lockById(id)
                    .orElseThrow(() -> new NotFoundException("Commande introuvable"));
            verifierLecture(c, auteur);
            StatutCommande cible = r.statut();
            if (cible == StatutCommande.TERMINEE) {
                if (auteur.role() != Role.CAISSIER) throw new ForbiddenException("Clôture réservée au caissier");
                throw new BusinessException("Utilisez les opérations d'encaissement de la caisse");
            }
            boolean autorise = switch (auteur.role()) {
                case SERVEUR -> cible == StatutCommande.CONFIRMEE || cible == StatutCommande.SERVIE || cible == StatutCommande.ANNULEE;
                case CAISSIER -> (c.modeConsommation() != ModeConsommation.SUR_PLACE &&
                        (cible == StatutCommande.CONFIRMEE || cible == StatutCommande.ANNULEE))
                        || (c.modeConsommation() == ModeConsommation.A_EMPORTER && cible == StatutCommande.SERVIE);
                case CUISINIER -> false;
                case RESPONSABLE -> cible != StatutCommande.EN_LIVRAISON
                        && cible != StatutCommande.LIVREE
                        && cible != StatutCommande.EN_PREPARATION
                        && cible != StatutCommande.PRETE
                        && cible != StatutCommande.TERMINEE;
                default -> false;
            };
            if (!autorise) throw new ForbiddenException("Action non autorisée pour ce rôle");
            if (cible == StatutCommande.EN_PREPARATION && c.statut() != StatutCommande.CONFIRMEE)
                throw new BusinessException("La commande doit être confirmée avant préparation");
            if (cible == StatutCommande.SERVIE && c.modeConsommation() == ModeConsommation.LIVRAISON)
                throw new BusinessException("Une commande en livraison doit suivre son parcours de livraison");
            if (cible == StatutCommande.ANNULEE && c.statut() == StatutCommande.EN_LIVRAISON)
                throw new BusinessException("Utilisez le parcours de livraison");
            return changerStatut(id, r, auteur.id());
        });
    }

    /** Appelé par les modules caisse/facturation après insertion du reçu, dans la même transaction. */
    public void cloturerEncaissee(long id, long encaissementId, AuthUser auteur) {
        if (auteur.role() != Role.CAISSIER)
            throw new ForbiddenException("Clôture réservée au caissier");
        db.runInTransaction(() -> {
            Commande c = commandes.lockById(id).orElseThrow(() -> new NotFoundException("Commande introuvable"));
            boolean eligible = c.modeConsommation() == ModeConsommation.LIVRAISON
                    ? c.statut() == StatutCommande.LIVREE : c.statut() == StatutCommande.SERVIE;
            if (!eligible) throw new BusinessException("Commande non encaissable");
            boolean recu = db.withConnection(conn -> {
                try (var ps = conn.prepareStatement("""
                        SELECT 1
                        FROM encaissement_commande ec
                        JOIN encaissement e ON e.id = ec.encaissement_id
                        LEFT JOIN facture f ON f.commande_id = ec.commande_id AND f.statut <> 'ANNULEE'
                        WHERE ec.commande_id = ? AND e.id = ? AND e.caissier_id = ?
                          AND ec.mode_consommation = ?
                          AND ec.montant = COALESCE(f.montant_net_a_payer, ?)
                          AND (f.id IS NULL OR (f.statut = 'PAYEE' AND f.montant_paye = f.montant_net_a_payer))
                        """)) {
                    ps.setLong(1, id);
                    ps.setLong(2, encaissementId);
                    ps.setLong(3, auteur.id());
                    ps.setString(4, c.modeConsommation().name());
                    ps.setBigDecimal(5, c.montantTotal());
                    try (var rs = ps.executeQuery()) {
                        return rs.next();
                    }
                }
            });
            if (!recu) throw new BusinessException("Reçu d'encaissement obligatoire");
            appliquerStatut(id, new StatutCommandeRequest(StatutCommande.TERMINEE,
                    "Encaissement #" + encaissementId), auteur.id());
        });
    }

    public CommandeDetailDto changerStatut(long id, StatutCommandeRequest r, Long employeId) {
        if (r.statut() == StatutCommande.TERMINEE)
            throw new BusinessException("La clôture doit être effectuée par le caissier");
        if (r.statut() == StatutCommande.EN_PREPARATION || r.statut() == StatutCommande.PRETE) throw new BusinessException("Utilisez la file de cuisine");
        return appliquerStatut(id, r, employeId);
    }

    public void statutDepuisCuisine(long id, StatutCommande statut, long employeId) {
        if (statut != StatutCommande.EN_PREPARATION && statut != StatutCommande.PRETE) throw new BusinessException("Statut cuisine invalide");
        appliquerStatut(id, new StatutCommandeRequest(statut, "Préparation cuisine"), employeId);
    }

    private CommandeDetailDto appliquerStatut(long id, StatutCommandeRequest r, Long employeId) {
        return db.inTransaction(() -> {
            Commande c = commandes.lockById(id)
                    .orElseThrow(() -> new NotFoundException("Commande introuvable"));

            if (!c.statut().peutPasserA(r.statut())) {
                throw new BusinessException("Transition de statut impossible : " + c.statut() + " -> " + r.statut());
            }

            commandes.changerStatut(id, r.statut());
            if (r.statut() == StatutCommande.CONFIRMEE) eventBus.publish(new com.restaurant.events.CommandeConfirmeeEvent(id));
            historique.creer(id, employeId, c.statut(), r.statut(), r.descriptionChangement());

            eventBus.publish(new CommandeStatutChangeEvent(
                    id,
                    c.numeroUnique(),
                    c.modeConsommation(),
                    c.statut(),
                    r.statut(),
                    c.clientId(),
                    employeId
            ));

            if (r.statut() == StatutCommande.ANNULEE) {
                db.withConnection(conn -> {
                    try (var ps = conn.prepareStatement("UPDATE poste_cuisine p JOIN (SELECT poste_cuisine_id, COUNT(*) AS n FROM ligne_commande WHERE commande_id = ? AND statut_preparation IN ('EN_ATTENTE','EN_PREPARATION') AND poste_cuisine_id IS NOT NULL GROUP BY poste_cuisine_id) x ON x.poste_cuisine_id = p.id SET p.charge_actuelle = GREATEST(p.charge_actuelle - x.n, 0)")) {
                        ps.setLong(1, id);
                        ps.executeUpdate();
                    }
                    return null;
                });
                lignes.annulerEnAttente(id);
                // Une livraison associée ne reste pas active après annulation.
                LivraisonDao livraisons = new LivraisonDao(db);
                livraisons.findByCommandeId(id).filter(l -> !l.statut().estFinale())
                        .ifPresent(l -> livraisons.changerStatut(l.id(), StatutLivraison.ECHOUEE,
                                "Commande annulée", null, null, null));
                eventBus.publish(new CommandeAnnuleeEvent(
                        id,
                        c.numeroUnique(),
                        c.statut(),
                        employeId,
                        r.descriptionChangement(),
                        lignes.findByCommandeId(id)
                ));
            }

            return getById(id);
        });
    }

    public CommandeDetailDto annuler(long id, String motif, Long employeId) {
        String description = (motif == null || motif.isBlank()) ? "Annulation de la commande" : motif;
        var req = new StatutCommandeRequest(StatutCommande.ANNULEE, description);
        req.validate();
        return changerStatut(id, req, employeId);
    }

    /** Verrouille chaque produit via Catalogue, en ordre stable, jusqu'au commit. */
    private void verifierProduits(CommandeRequest r) {
        // Même produit sur plusieurs lignes (instructions différentes) : seuil sur le total.
        Map<Long, Long> quantites = new TreeMap<>();
        for (LigneCommandeRequest ligne : r.lignes())
            quantites.merge(ligne.produitId(), ligne.quantite().longValue(), Long::sum);
        r.lignes().stream()
                .sorted(Comparator.comparing(LigneCommandeRequest::produitId))
                .forEach(ligne -> catalogue.verifierPourCommande(
                        ligne.produitId(), quantites.get(ligne.produitId()), ligne.prixUnitaireApplique()));
    }

    private static BigDecimal calculerTotal(CommandeRequest r) {
        BigDecimal sousTotal = BigDecimal.ZERO;
        for (LigneCommandeRequest l : r.lignes()) {
            sousTotal = sousTotal.add(
                    l.prixUnitaireApplique().multiply(BigDecimal.valueOf(l.quantite()))
            );
        }
        return sousTotal.add(r.fraisLivraisonOuZero());
    }

    private static String genererNumero() {
        String horodatage = LocalDateTime.now().format(FORMAT_NUMERO);
        String suffixe = UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
        return "CMD-" + horodatage + "-" + suffixe;
    }
}
