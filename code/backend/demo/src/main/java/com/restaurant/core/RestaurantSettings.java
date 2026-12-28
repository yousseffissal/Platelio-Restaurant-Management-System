package com.restaurant.core;

import com.restaurant.core.exception.*;
import com.restaurant.personnel.dao.JournalDao;
import com.restaurant.personnel.service.JournalService;
import java.math.BigDecimal;
import java.time.*;
import java.util.concurrent.ConcurrentHashMap;

/** Regroupe les paramètres configurables du restaurant et leurs routes. */
public final class RestaurantSettings {
    public record PublicSettings(BigDecimal fraisLivraison, String telephone, boolean ouvert) {}

    public record SettingsRequest(BigDecimal fraisLivraison, String telephone) {}

    public record CodeRequest(String motDePasse, String code) {}

    private final Database db;
    private static final ConcurrentHashMap<Long, Long> attempts = new ConcurrentHashMap<>();

    public RestaurantSettings(Database db) {
        this.db = db;
    }

    public static boolean ouvert() {
        return LocalTime.now(ZoneId.of("Africa/Casablanca")).getHour() >= 8;
    }

    public PublicSettings lire() {
        return db.withConnection(c -> {
            try (var p = c.prepareStatement("SELECT frais_livraison,telephone FROM restaurant_parametres WHERE id=1");var rs = p.executeQuery()) {
                if (!rs.next()) throw new BusinessException("Paramètres du restaurant manquants");
                return new PublicSettings(rs.getBigDecimal(1), rs.getString(2), ouvert());
            }
        });
    }

    public PublicSettings modifier(SettingsRequest r, long auteur) {
        if (r.fraisLivraison() == null || r.fraisLivraison().signum()<0 || r.fraisLivraison().compareTo(new BigDecimal("9999.99"))>0 || r.fraisLivraison()
                .stripTrailingZeros().scale()>2)
            throw new ValidationException("Frais de livraison invalides");
        String tel = r.telephone() == null ? "" : r.telephone().trim();
        if (!tel.isEmpty() && !tel.matches("[+0-9 ()-]{6,30}")) throw new ValidationException("Téléphone invalide");
        return db.inTransaction(() -> {
            db.withConnection(c -> {
                try (var p = c.prepareStatement("UPDATE restaurant_parametres SET frais_livraison=?,telephone=? WHERE id=1")) {
                    p.setBigDecimal(1, r.fraisLivraison());
                    p.setString(2, tel);
                    p.executeUpdate();
                    return null;
                }
            });
            new JournalService(new JournalDao(db)).enregistrer(auteur, "RESTAURANT_PARAMETRES", "Tarif de livraison et téléphone modifiés");
            return lire();
        });
    }

    private static boolean secret(String value) {
        return value != null && !value.isBlank() && value.getBytes(java.nio.charset.StandardCharsets.UTF_8).length <= 72;
    }

    public void changerCode(CodeRequest r, long auteur) {
        if (!secret(r.motDePasse()) || !secret(r.code()) || r.code().length()<8) throw new ValidationException("Code de 8 caractères minimum, 72 octets maximum");
        db.runInTransaction(() -> db.withConnection(c -> {
            try (var p = c.prepareStatement("SELECT mot_de_passe_hash FROM employe WHERE id=? AND role='RESPONSABLE' AND actif=TRUE FOR UPDATE")) {
                p.setLong(1, auteur);
                try (var rs = p.executeQuery()) {
                    if (!rs.next() || !PasswordHasher.matches(r.motDePasse(), rs.getString(1))) throw new ForbiddenException("Mot de passe responsable incorrect");
                }
            }
            try (var p = c.prepareStatement("UPDATE restaurant_parametres SET code_remboursement_hash=? WHERE id=1")) {
                p.setString(1, PasswordHasher.hash(r.code()));
                p.executeUpdate();
            }
            new JournalService(new JournalDao(db)).enregistrer(auteur, "CODE_REMBOURSEMENT_MODIFIE", "Code d'autorisation renouvelé");
            return null;
        }));
    }

    public long autoriser(long caissier, String matricule, String password, String code) {
        if (!secret(password) || !secret(code) || matricule == null || matricule.length()>100) throw new ForbiddenException("Autorisation responsable requise");
        long now = System.currentTimeMillis();
        Long prev = attempts.putIfAbsent(caissier, now);
        if (prev != null && (now-prev<5000 || !attempts.replace(caissier, prev, now))) throw new ForbiddenException("Patientez cinq secondes avant de réessayer");
        return db.withConnection(c -> {
            try (var p = c.prepareStatement("SELECT e.id,e.mot_de_passe_hash,r.code_remboursement_hash FROM employe e CROSS JOIN restaurant_parametres r WHERE r.id=1 AND e.matricule=? AND e.role='RESPONSABLE' AND e.actif=TRUE")) {
                p.setString(1, matricule.trim());
                try (var rs = p.executeQuery()) {
                    if (!rs.next() || rs.getString(3) == null || !PasswordHasher.matches(password, rs.getString(2)) || !PasswordHasher.matches(code,
                            rs.getString(3))) throw new ForbiddenException("Autorisation responsable incorrecte");
                    return rs.getLong(1);
                }
            }
        });
    }

    public void routes(Router r) {
        r.get("/api/restaurant/parametres", Role.PUBLIC, c -> c.noStore().json(lire()));
        r.put("/api/admin/restaurant/parametres", Role.RESPONSABLE, c -> c.noStore().json(modifier(c.body(SettingsRequest.class),
                c.currentUser().id())));
        r.put("/api/admin/restaurant/code-remboursement", Role.RESPONSABLE, c -> {
            changerCode(c.body(CodeRequest.class), c.currentUser().id());
            c.noContent();
        });
    }
}
