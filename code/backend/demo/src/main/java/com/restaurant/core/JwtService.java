package com.restaurant.core;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.restaurant.core.exception.UnauthorizedException;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/** Génère et vérifie les jetons d’authentification. */
public class JwtService {
    private static final Base64.Encoder ENC = Base64.getUrlEncoder().withoutPadding();
    private static final String HEADER = encode("{\"alg\":\"HS256\",\"typ\":\"JWT\"}");

    private final SecretKeySpec key;
    private final long minutes;

    public record Claims(AuthUser user, String jti, long issuedAt, long expiresAt) {}

    public record IssuedToken(String token, Claims claims) {}

    public JwtService(String secret, long minutes) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32)
            throw new IllegalStateException("jwt.secret : 32 octets minimum (variable JWT_SECRET)");
        if (minutes <= 0)
            throw new IllegalStateException("jwt.duree.minutes doit être positive");
        this.key = new SecretKeySpec(bytes, "HmacSHA256");
        this.minutes = minutes;
    }

    public IssuedToken generate(AuthUser user) {
        if (user.id() <= 0 || user.role() == null
                || user.role() == Role.PUBLIC || user.role() == Role.TOUS)
            throw new IllegalArgumentException("Utilisateur JWT invalide");

        long now = Instant.now().getEpochSecond();
        long exp = Math.addExact(now, Math.multiplyExact(minutes, 60L));
        String jti = UUID.randomUUID().toString();

        JsonObject p = new JsonObject();
        p.addProperty("sub", user.id());
        p.addProperty("role", user.role().name());
        p.addProperty("iat", now);
        p.addProperty("exp", exp);
        p.addProperty("jti", jti);

        String data = HEADER + "." + encode(p.toString());
        return new IssuedToken(data + "." + sign(data), new Claims(user, jti, now, exp));
    }

    public Claims verify(String token) {
        if (token == null || token.length() > 8192)
            throw new UnauthorizedException("Jeton invalide");
        String[] parts = token.split("\\.", -1);

        if (parts.length != 3 || !HEADER.equals(parts[0])
                || !MessageDigest.isEqual(
                        sign(parts[0] + "." + parts[1]).getBytes(StandardCharsets.UTF_8),
                        parts[2].getBytes(StandardCharsets.UTF_8)))
            throw new UnauthorizedException("Jeton invalide");

        try {
            JsonObject p = JsonParser.parseString(
                    new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8))
                    .getAsJsonObject();

            long id = p.get("sub").getAsLong();
            Role role = Role.valueOf(p.get("role").getAsString());
            long issuedAt = p.get("iat").getAsLong();
            long expiresAt = p.get("exp").getAsLong();
            String jti = p.get("jti").getAsString();
            long now = Instant.now().getEpochSecond();

            if (expiresAt <= now)
                throw new UnauthorizedException("Jeton expiré");

            if (id <= 0 || role == Role.PUBLIC || role == Role.TOUS
                    || issuedAt <= 0 || issuedAt > now || expiresAt <= issuedAt
                    || !UUID.fromString(jti).toString().equals(jti))
                throw new UnauthorizedException("Jeton invalide");

            return new Claims(new AuthUser(id, role), jti, issuedAt, expiresAt);
        } catch (UnauthorizedException e) {
            throw e;
        } catch (RuntimeException e) {
            // Jetons mal formés ou anciens jetons dépourvus de jti/iat.
            throw new UnauthorizedException("Jeton invalide, veuillez vous reconnecter");
        }
    }

    private static String encode(String s) {
        return ENC.encodeToString(s.getBytes(StandardCharsets.UTF_8));
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(key);
            return ENC.encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}
