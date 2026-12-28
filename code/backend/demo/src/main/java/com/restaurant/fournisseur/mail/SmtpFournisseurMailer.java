package com.restaurant.fournisseur.mail;

import com.restaurant.core.Config;
import com.restaurant.fournisseur.dto.BonCommandeDto;
import jakarta.mail.*;
import jakarta.mail.internet.*;
import jakarta.mail.util.ByteArrayDataSource;
import jakarta.activation.DataHandler;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Properties;
import java.util.Date;

public final class SmtpFournisseurMailer implements FournisseurMailer {
    private final Config config;

    public SmtpFournisseurMailer(Config config) {
        this.config = config;
    }

    public boolean simulation() {
        String mode = config.getOrDefault("fournisseur.envoi.mode", "simulation");
        if (!mode.equals("simulation") && !mode.equals("smtp"))
            throw new IllegalStateException("fournisseur.envoi.mode doit être simulation ou smtp");
        return mode.equals("simulation");
    }

    @Override public void envoyer(String destinataire, BonCommandeDto bon, String lien)
            throws MessagingException, IOException {
        if (simulation()) throw new IllegalStateException("Pas de SMTP en simulation");
        String tls = config.getOrDefault("smtp.tls", "starttls");
        if (!tls.equals("starttls") && !tls.equals("ssl"))
            throw new MessagingException("Mode TLS non pris en charge");
        String host = config.getOrDefault("smtp.host", "");
        String user = config.getOrDefault("smtp.user", "");
        String password = config.getOrDefault("smtp.password", "");
        String from = config.getOrDefault("smtp.from", "");
        if (host.isBlank() || user.isBlank() || password.isBlank() || from.isBlank())
            throw new MessagingException("Configuration SMTP incomplète");
        Properties props = new Properties();
        props.setProperty("mail.smtp.host", host);
        props.setProperty("mail.smtp.port", config.getOrDefault("smtp.port", tls.equals("ssl") ? "465" : "587"));
        props.setProperty("mail.smtp.auth", "true");
        props.setProperty("mail.smtp.ssl.checkserveridentity", "true");
        props.setProperty("mail.smtp.ssl.protocols", "TLSv1.2 TLSv1.3");
        props.setProperty("mail.smtp.ssl.enable", Boolean.toString(tls.equals("ssl")));
        props.setProperty("mail.smtp.starttls.enable", Boolean.toString(tls.equals("starttls")));
        props.setProperty("mail.smtp.starttls.required", Boolean.toString(tls.equals("starttls")));
        props.setProperty("mail.smtp.connectiontimeout", "10000");
        props.setProperty("mail.smtp.timeout", "10000");
        props.setProperty("mail.smtp.writetimeout", "10000");
        Session session = Session.getInstance(props);
        MimeMessage message = construire(session, from, destinataire, bon, lien);
        Transport.send(message, user, password);
    }

    static MimeMessage construire(Session session, String from, String destinataire, BonCommandeDto bon, String lien)
            throws MessagingException, IOException {
        MimeMessage message = new MimeMessage(session);
        message.setFrom(new InternetAddress(from, true));
        message.setRecipient(Message.RecipientType.TO, new InternetAddress(destinataire, true));
        message.setSubject("Platelio - Bon de commande " + bon.reference(), StandardCharsets.UTF_8.name());
        message.setSentDate(new Date());
        MimeBodyPart texte = new MimeBodyPart();
        texte.setText("Bonjour " + bon.fournisseur() + ",\n\n"
                + "Veuillez trouver ci-joint notre bon de commande " + bon.reference() + ".\n"
                + "Montant : " + bon.montantTotal().toPlainString() + " DH.\n"
                + "Livraison souhaitée : " + bon.dateLivraisonPrevue() + ".\n\n"
                + "Pour accepter ou refuser cette demande, ouvrez ce lien personnel :\n" + lien
                + "\n\nCe lien expire le " + bon.expireLe() + " UTC. Ne le transmettez pas.\n\nPlatelio",
                StandardCharsets.UTF_8.name());
        MimeBodyPart pdf = new MimeBodyPart();
        pdf.setDataHandler(new DataHandler(new ByteArrayDataSource(BonCommandePdf.creer(bon), "application/pdf")));
        pdf.setFileName(bon.reference() + ".pdf");
        MimeMultipart contenu = new MimeMultipart();
        contenu.addBodyPart(texte);
        contenu.addBodyPart(pdf);
        message.setContent(contenu);
        message.saveChanges();
        return message;
    }
}
