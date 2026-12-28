package com.restaurant.core;

import org.mindrot.jbcrypt.BCrypt;

/** Centralise le hachage et la vérification des mots de passe. */
public final class PasswordHasher {
    private PasswordHasher() {}

    public static String hash(String password) {
        return BCrypt.hashpw(password, BCrypt.gensalt(12));
    }

    public static boolean matches(String password, String hash) {
        return BCrypt.checkpw(password, hash);
    }
}
