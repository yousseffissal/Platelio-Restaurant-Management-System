package com.restaurant.core;

import com.google.gson.*;
import com.restaurant.core.exception.UnauthorizedException;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.time.Instant;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

public class JwtService {
    private static final Base64.Encoder ENC = Base64.getUrlEncoder().withoutPadding();
    private final SecretKeySpec key; //Contient la clé secrète qui sera utilisée pour signer les tokens.
    private final long minutes; //Définit la durée de validité du token en minutes.

    public JwtService(String secret, long minutes) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) throw new IllegalStateException("jwt.secret : 32 caractères minimum (variable JWT_SECRET)");
        this.key = new SecretKeySpec(bytes, "HmacSHA256");
        this.minutes = minutes;
    }
    //Génère un JWT
    public String generate(AuthUser user) {
        JsonObject p = new JsonObject();
        p.addProperty("sub", user.id());
        p.addProperty("role", user.role().name());
        p.addProperty("exp", Instant.now().getEpochSecond() + minutes * 60);
        String data = encode("{\"alg\":\"HS256\",\"typ\":\"JWT\"}") + "." + encode(p.toString());
        return data + "." + sign(data);
    }
    //Vérifie le JWT et récupère l'utilisateur
    public AuthUser verify(String token) {
        String[] parts = token.split("\\.");
        if (parts.length != 3 || !MessageDigest.isEqual(
                sign(parts[0] + "." + parts[1]).getBytes(StandardCharsets.UTF_8),
                parts[2].getBytes(StandardCharsets.UTF_8)))
            throw new UnauthorizedException("Jeton invalide");
        JsonObject p = JsonParser.parseString(
                new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8)).getAsJsonObject();
        if (p.get("exp").getAsLong() <= Instant.now().getEpochSecond()) throw new UnauthorizedException("Jeton expiré");
        return new AuthUser(p.get("sub").getAsLong(), Role.valueOf(p.get("role").getAsString()));
    }
    private static String encode(String s) { return ENC.encodeToString(s.getBytes(StandardCharsets.UTF_8)); }
    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(key);
            return ENC.encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) { throw new IllegalStateException(e); }
    }
}
