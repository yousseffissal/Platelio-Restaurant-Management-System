package com.restaurant.core;

import com.restaurant.core.exception.ValidationException;
import com.restaurant.core.exception.PayloadTooLargeException;
import com.sun.net.httpserver.HttpExchange;
import java.io.*;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.*;
/** Encapsule la requête HTTP, les paramètres, l’identité et la réponse. */
/** Encapsule la requête HTTP, les paramètres, l’identité et la réponse. */
public class Context {
    private final HttpExchange ex;
    private final Map<String, String> pathParams = new HashMap<>();
    private int status = 200;
    private boolean sent;
    private AuthUser user;

    private String sessionJti;

    Context(HttpExchange ex) {
        this.ex = ex;
    }

    void pathParam(String name, String value) {
        pathParams.put(name, value);
    }

    public String pathParam(String name) {
        return pathParams.get(name);
    }

    public long pathLong(String name) {
        try {
            return Long.parseLong(pathParams.get(name));
        }
        catch (NumberFormatException e) {
            throw new ValidationException("Paramètre invalide : " + name);
        }
    }

    /** Renvoie null si le paramètre est absent. */
    public String queryParam(String name) {
        String q = ex.getRequestURI().getRawQuery();
        if (q == null) return null;
        for (String pair : q.split("&")) {
            String[] kv = pair.split("=", 2);
            if (decode(kv[0]).equals(name)) return kv.length > 1 ? decode(kv[1]) : "";
        }
        return null;
    }

    private static String decode(String s) {
        return URLDecoder.decode(s, StandardCharsets.UTF_8);
    }

    public <T> T body(Class<T> type) throws IOException {
        byte[] bytes = ex.getRequestBody().readNBytes(1_000_001);
        if (bytes.length > 1_000_000) throw new ValidationException("Corps de requête trop volumineux");
        T value;
        try {
            value = JsonUtil.GSON.fromJson(new String(bytes, StandardCharsets.UTF_8), type);
        }
        catch (RuntimeException e) {
            throw new ValidationException("JSON invalide");
        }
        if (value == null) throw new ValidationException("Corps de requête vide");
        return value;
    }

    /** Lecture bornée pour les requêtes binaires/multipart, sans changer body(JSON). */
    public byte[] rawBody(int maxBytes) throws IOException {
        if (maxBytes <= 0 || maxBytes == Integer.MAX_VALUE)
            throw new IllegalArgumentException("Limite de corps invalide");
        String length = header("Content-Length");
        if (length != null) {
            try {
                long declared = Long.parseLong(length);
                if (declared < 0) throw new NumberFormatException();
                if (declared > maxBytes) throw new PayloadTooLargeException("Corps de requête trop volumineux");
            } catch (NumberFormatException e) {
                throw new ValidationException("Content-Length invalide");
            }
        }
        byte[] data = ex.getRequestBody().readNBytes(maxBytes + 1);
        if (data.length > maxBytes)
            throw new PayloadTooLargeException("Corps de requête trop volumineux");
        return data;
    }

    /** Réponse binaire avec un type déterminé par le serveur. */
    public void binary(byte[] bytes, String contentType) throws IOException {
        ex.getResponseHeaders().set("Content-Type", contentType);
        ex.getResponseHeaders().set("X-Content-Type-Options", "nosniff");
        sent = true;
        ex.sendResponseHeaders(status, bytes.length);
        ex.getResponseBody().write(bytes);
    }

    public String header(String name) {
        return ex.getRequestHeaders().getFirst(name);
    }

    /** Empêche la mise en cache des réponses contenant un jeton ou un profil privé. */
    public Context noStore() {
        ex.getResponseHeaders().set("Cache-Control", "no-store");
        return this;
    }

    public Context status(int code) {
        status = code;
        return this;
    }

    public void json(Object value) throws IOException {
        byte[] bytes = JsonUtil.GSON.toJson(value).getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        sent = true;
        ex.sendResponseHeaders(status, bytes.length);
        ex.getResponseBody().write(bytes);
    }

    public void noContent() throws IOException {
        sent = true;
        ex.sendResponseHeaders(204, -1);
    }

    boolean sent() {
        return sent;
    }

    void currentUser(AuthUser u) {
        user = u;
    }

    /** Null sur une route publique. */
    public AuthUser currentUser() {
        return user;
    }

    void currentSessionJti(String jti) {
        sessionJti = jti;
    }

    /** Identifiant de la session ayant authentifié la requête. */
    public String currentSessionJti() {
        return sessionJti;
    }
}
