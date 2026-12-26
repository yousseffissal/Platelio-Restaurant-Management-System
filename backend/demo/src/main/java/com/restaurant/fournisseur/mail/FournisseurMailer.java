package com.restaurant.fournisseur.mail;

import com.restaurant.fournisseur.dto.BonCommandeDto;
import java.io.IOException;
import jakarta.mail.MessagingException;

public interface FournisseurMailer {
    boolean simulation();
    void envoyer(String destinataire, BonCommandeDto bon, String lien) throws MessagingException, IOException;
}
