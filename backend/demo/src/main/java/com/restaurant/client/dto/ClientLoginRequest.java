package com.restaurant.client.dto;

import com.restaurant.core.exception.ValidationException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.regex.Pattern;

public record ClientLoginRequest(String email, String motDePasse) {
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    public String emailNormalise() {
        return normaliserEmail(email);
    }

    public void validate() {
        emailNormalise();
        verifierMotDePasse(motDePasse, false);
    }

    static String normaliserEmail(String email) {
        if (email == null) throw new ValidationException("Email obligatoire");
        String valeur = email.strip().toLowerCase(Locale.ROOT);
        if (valeur.length() > 120 || !EMAIL.matcher(valeur).matches())
            throw new ValidationException("Email invalide");
        return valeur;
    }

    static void verifierMotDePasse(String password, boolean inscription) {
        if (password == null || password.isBlank() || password.indexOf(0) >= 0)
            throw new ValidationException("Mot de passe obligatoire");
        if (inscription && password.codePointCount(0, password.length()) < 15)
            throw new ValidationException("Mot de passe : 15 caractères minimum");
        if (password.getBytes(StandardCharsets.UTF_8).length > 72)
            throw new ValidationException("Mot de passe : 72 octets maximum");
    }
}
