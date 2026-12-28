package com.restaurant.fournisseur.dto;

import com.restaurant.core.exception.ValidationException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.AddressException;

public record FournisseurRequest(String raisonSociale, String adresse, String telephone, String email, int delaiLivraisonJours) {
    public void validate() {
        if (raisonSociale == null || raisonSociale.isBlank() || raisonSociale.length() > 150)
            throw new ValidationException("Raison sociale obligatoire (150 caractères maximum)");
        if (adresse != null && adresse.length() > 255 || telephone != null && telephone.length() > 20)
            throw new ValidationException("Adresse ou téléphone trop long");
        if (delaiLivraisonJours < 0 || delaiLivraisonJours > 365)
            throw new ValidationException("Délai de livraison invalide (0 à 365 jours)");
        if (email != null && !email.isBlank()) validerEmail(email);
    }

    public static void validerEmail(String email) {
        try {
            if (email == null || email.length() > 120 || !email.contains("@") || email.contains("\r") || email.contains("\n"))
                throw new AddressException();
            InternetAddress a = new InternetAddress(email, true);
            a.validate();
            if (a.isGroup() || !email.equals(a.getAddress())) throw new AddressException();
        } catch (AddressException e) {
            throw new ValidationException("Adresse email du fournisseur invalide ou absente");
        }
    }
}
