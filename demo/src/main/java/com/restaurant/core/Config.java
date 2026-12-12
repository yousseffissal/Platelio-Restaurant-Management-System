package com.restaurant.core;

import java.io.*;
import java.util.Properties;

public class Config {
    private final Properties props;
    public Config(Properties props) { this.props = props; }

    public static Config load() {
        try (InputStream in = Config.class.getResourceAsStream("/application.properties")) {
            Properties p = new Properties();
            p.load(in);
            return new Config(p);
        } catch (IOException e) { throw new UncheckedIOException(e); }
    }
    public String get(String key) {
        String env = System.getenv(key.toUpperCase(java.util.Locale.ROOT).replace('.', '_'));
        String v = env != null ? env : props.getProperty(key);
        if (v == null) throw new IllegalStateException("Configuration absente : " + key);
        return v;
    }
    public int getInt(String key) { return Integer.parseInt(get(key).trim()); }
}
