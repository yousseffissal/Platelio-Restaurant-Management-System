package com.restaurant.fournisseur.service;

import com.restaurant.core.Config;
import com.restaurant.core.Database;
import com.restaurant.core.JsonUtil;
import com.restaurant.core.exception.*;
import com.restaurant.fournisseur.dao.*;
import com.restaurant.fournisseur.dto.*;
import com.restaurant.fournisseur.mail.FournisseurMailer;
import com.restaurant.fournisseur.model.*;
import com.restaurant.fournisseur.model.InvitationFournisseur.Decision;
import com.restaurant.fournisseur.model.InvitationFournisseur.EtatEnvoi;
import com.restaurant.personnel.service.JournalService;
import com.restaurant.stock.service.StockService;
import jakarta.mail.MessagingException;
import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.time.*;
import java.util.Base64;
import java.util.HexFormat;

/** Coordonne les invitations sécurisées et les réponses des fournisseurs. */
public final class InvitationFournisseurService {
    private final Database db;
    private final CommandeFournisseurRepository commandes;
    private final LigneCommandeFournisseurRepository lignes;
    private final InvitationFournisseurDao invitations;
    private final FournisseurService fournisseurs;
    private final CommandeFournisseurService gestion;
    private final StockService stock;
    private final JournalService journal;
    private final FournisseurMailer mailer;
    private final Config config;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public InvitationFournisseurService(Database db, CommandeFournisseurRepository commandes,
            LigneCommandeFournisseurRepository lignes, InvitationFournisseurDao invitations,
            FournisseurService fournisseurs, CommandeFournisseurService gestion, StockService stock,
            JournalService journal, FournisseurMailer mailer, Config config, Clock clock) {
        this.db = db;
        this.commandes = commandes;
        this.lignes = lignes;
        this.invitations = invitations;
        this.fournisseurs = fournisseurs;
        this.gestion = gestion;
        this.stock = stock;
        this.journal = journal;
        this.mailer = mailer;
        this.config = config;
        this.clock = clock;
    }

    private record Preparation(String token, InvitationFournisseur invitation, BonCommandeDto bon) {}

    private LocalDateTime now() {
        return LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC);
    }

    /** Prépare le jeton en transaction ; aucun appel réseau ne retient un verrou SQL. */
    public EnvoiFournisseurDto envoyer(long id, long employeId) {
        boolean simulation = mailer.simulation();
        String base = frontend();
        int heures = Integer.parseInt(config.getOrDefault("fournisseur.invitation.heures", "72"));
        if (heures < 1 || heures > 168) throw new IllegalStateException("Durée d'invitation invalide (1 à 168 h)");
        Preparation p = db.inTransaction(() -> {
            CommandeFournisseur c = verrouiller(id);
            if (c.statut() != StatutCommandeFournisseur.BROUILLON && c.statut() != StatutCommandeFournisseur.ENVOYEE)
                throw new BusinessException("Ce bon n'est plus en attente d'envoi");
            var ancienne = invitations.verrouiller(id).orElse(null);
            LocalDateTime date = now();
            if (ancienne != null && ancienne.decision() != Decision.EN_ATTENTE)
                throw new BusinessException("Le fournisseur a déjà répondu");
            if (ancienne != null && ancienne.etatEnvoi() == EtatEnvoi.EN_COURS && ancienne.creeLe().plusMinutes(2).isAfter(date))
                throw new BusinessException("Envoi déjà en cours. Réessayez dans deux minutes si nécessaire.");
            Fournisseur f = fournisseurs.getById(c.fournisseurId());
            if (!simulation) FournisseurRequest.validerEmail(f.email());
            byte[] alea = new byte[32];
            random.nextBytes(alea);
            String token = Base64.getUrlEncoder().withoutPadding().encodeToString(alea);
            if (c.statut() == StatutCommandeFournisseur.BROUILLON) {
                c = c.changerStatut(StatutCommandeFournisseur.ENVOYEE);
                commandes.mettreAJour(c);
            }
            LocalDateTime expiration = date.plusHours(heures);
            var document = construireBon(c, f, expiration);
            // Une relance conserve le document déjà transmis, même si les données du catalogue ont changé.
            if (ancienne != null) {
                var original = JsonUtil.GSON.fromJson(ancienne.bonJson(), BonCommandeDto.class);
                document = new BonCommandeDto(original.reference(), original.fournisseur(), original.dateCreation(),
                        original.dateLivraisonPrevue(), original.montantTotal(), c.statut(), Decision.EN_ATTENTE,
                        expiration, true, original.articles());
            }
            var i = new InvitationFournisseur(id, hash(token), f.email(), JsonUtil.GSON.toJson(document),
                    date, expiration,
                    simulation ? EtatEnvoi.LIEN_MANUEL : EtatEnvoi.EN_COURS, Decision.EN_ATTENTE, null);
            invitations.remplacer(i);
            journal.enregistrer(employeId, "FOURNISSEUR_INVITATION", "Bon " + c.reference() + (simulation ? " : lien manuel" : " : envoi SMTP demandé"));
            return new Preparation(token, i, document);
        });
        String lien = base + "/fournisseur/reponse#" + p.token();
        if (simulation) return new EnvoiFournisseurDto(gestion.detail(id), lien, "Lien créé. Aucun email envoyé (mode simulation).");

        EtatEnvoi resultat;
        try {
            mailer.envoyer(p.invitation().destinataire(), p.bon(), lien);
            resultat = EtatEnvoi.SMTP_ACCEPTE;
        } catch (MessagingException | IOException e) {
            // Pas de jeton, mot de passe ou corps du courriel dans les logs.
            resultat = EtatEnvoi.ECHEC;
        }
        EtatEnvoi etat = resultat;
        return db.inTransaction(() -> {
            CommandeFournisseur c = verrouiller(id);
            invitations.marquerEnvoi(id, p.invitation().empreinte(), etat);
            journal.enregistrer(employeId, "FOURNISSEUR_ENVOI", "Bon " + c.reference() + " : " + etat.name());
            CommandeFournisseurDto detail = gestion.detail(id);
            return new EnvoiFournisseurDto(detail, etat == EtatEnvoi.ECHEC ? lien : null,
                    etat == EtatEnvoi.SMTP_ACCEPTE
                    ? "Message accepté par le serveur SMTP. En attente de réponse."
                    : "Envoi non confirmé par SMTP. Vérifiez la configuration, réessayez ou transmettez le lien manuellement.");
        });
    }

    /** Consultation sans mutation ; le jeton reste valable en lecture jusqu'à expiration. */
    public BonCommandeDto consulter(String token) {
        return avecInvitation(token, (c, i) -> bon(c, i));
    }

    /** Une seule décision, sérialisée par verrou sur la commande, même en cas de double clic. */
    public BonCommandeDto repondre(ReponseFournisseurRequest req) {
        req.validateDecision();
        return avecInvitation(req.token(), (c, i) -> {
            if (!peutRepondre(c, i)) throw new BusinessException("Ce bon n'attend plus de réponse");
            LocalDateTime date = now();
            invitations.repondre(c.id(), req.decision(), date);
            if (req.decision() == Decision.REFUSEE) {
                c = c.changerStatut(StatutCommandeFournisseur.ANNULEE);
                commandes.mettreAJour(c);
            }
            // Auteur externe : date et décision dans invitation_fournisseur, pas de faux employé dans Journal.
            return bon(c, new InvitationFournisseur(i.commandeId(), i.empreinte(), i.destinataire(), i.bonJson(),
                    i.creeLe(), i.expireLe(), i.etatEnvoi(), req.decision(), date));
        });
    }

    private <T> T avecInvitation(String token, java.util.function.BiFunction<CommandeFournisseur, InvitationFournisseur,
            T> action) {
        String empreinte = hash(token);
        // Résolution hors transaction, puis contrôle de l'empreinte sous verrou.
        long id = invitations.parEmpreinte(empreinte).orElseThrow(InvitationFournisseurService::lienInvalide).commandeId();
        return db.inTransaction(() -> {
            CommandeFournisseur c = verrouiller(id);
            var i = invitations.verrouiller(id).filter(x -> x.empreinte().equals(empreinte) && x.expireLe().isAfter(now()))
                    .orElseThrow(InvitationFournisseurService::lienInvalide);
            return action.apply(c, i);
        });
    }

    private boolean peutRepondre(CommandeFournisseur c, InvitationFournisseur i) {
        return c.statut() == StatutCommandeFournisseur.ENVOYEE && i.decision() == Decision.EN_ATTENTE && i.expireLe().isAfter(now());
    }

    private BonCommandeDto bon(CommandeFournisseur c, InvitationFournisseur i) {
        BonCommandeDto snapshot = JsonUtil.GSON.fromJson(i.bonJson(), BonCommandeDto.class);
        return new BonCommandeDto(snapshot.reference(), snapshot.fournisseur(), snapshot.dateCreation(),
                snapshot.dateLivraisonPrevue(), snapshot.montantTotal(), c.statut(),
                i.decision(), i.expireLe(), peutRepondre(c, i), snapshot.articles());
    }

    private BonCommandeDto construireBon(CommandeFournisseur c, Fournisseur f, LocalDateTime expiration) {
        var articles = lignes.parCommande(c.id()).stream().map(l -> {
            var ingredient = stock.getIngredient(l.ingredientId());
            return new BonCommandeDto.Article(ingredient.designation(), ingredient.unite().name(),
                    l.quantiteCommandee(), l.prixUnitaireAchat());
        }).toList();
        return new BonCommandeDto(c.reference(), f.raisonSociale(),
                c.dateCreation(), c.dateLivraisonPrevue(), c.montantTotal(), c.statut(),
                Decision.EN_ATTENTE, expiration, true, articles);
    }

    private CommandeFournisseur verrouiller(long id) {
        return commandes.lockById(id).orElseThrow(() -> new NotFoundException("Commande fournisseur introuvable"));
    }

    private static NotFoundException lienInvalide() {
        return new NotFoundException("Lien invalide ou expiré. Contactez Platelio.");
    }

    private static String hash(String token) {
        if (token == null || !token.matches("[A-Za-z0-9_-]{43}")) throw lienInvalide();
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.US_ASCII)));
        }
        catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private String frontend() {
        String url = config.getOrDefault("fournisseur.frontend.url", "http://localhost:5173").replaceAll("/+$",
                "");
        URI uri = URI.create(url);
        boolean local = "localhost".equals(uri.getHost()) || "127.0.0.1".equals(uri.getHost());
        if (uri.getHost() == null || uri.getUserInfo() != null || uri.getQuery() != null || uri.getFragment() != null
                || (!"https".equals(uri.getScheme()) && !(local && "http".equals(uri.getScheme()))))
            throw new IllegalStateException("URL fournisseur HTTPS obligatoire (HTTP localhost uniquement en test)");
        return url;
    }
}
