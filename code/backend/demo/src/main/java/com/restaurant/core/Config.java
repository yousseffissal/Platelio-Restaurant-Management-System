package com.restaurant.core;

import java.io.*;
import java.util.Locale;
import java.util.Properties;

/** Charge la configuration du serveur et les valeurs de l’environnement. */
public class Config {

    private final Properties props;

    public Config(Properties props) {
        this.props = props;
    }

    public static Config load() {

        try (InputStream in = Config.class.getResourceAsStream(
                "/application.properties")) {

            if (in == null) {
                throw new IllegalStateException(
                    "Fichier application.properties introuvable. "
                    + "Copiez application.properties.example "
                    + "vers application.properties."
                );
            }

            Properties props = new Properties();

            props.load(in);

            return new Config(props);

        } catch (IOException e) {

            throw new UncheckedIOException(
                "Impossible de charger la configuration", e
            );
        }
    }

    public String get(String key) {
        String value = getOrDefault(key, null);
        if (value == null) {
            String envKey = key.toUpperCase(Locale.ROOT).replace('.', '_');
            throw new IllegalStateException(
                    "Configuration absente : " + key + " (variable : " + envKey + ")");
        }
        return value;
    }

    /** Une variable d'environnement garde la priorité sur le fichier. */
    public String getOrDefault(String key, String defaut) {
        String envKey = key.toUpperCase(Locale.ROOT).replace('.', '_');
        String env = System.getenv(envKey);
        return env != null ? env : props.getProperty(key, defaut);
    }

    public int getInt(String key) {

        try {

            return Integer.parseInt(get(key).trim());

        } catch (NumberFormatException e) {

            throw new IllegalStateException(
                "Configuration entière invalide : " + key
            );
        }
    }
}
