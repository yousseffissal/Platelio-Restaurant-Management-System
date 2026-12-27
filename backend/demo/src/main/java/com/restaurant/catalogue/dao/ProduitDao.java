package com.restaurant.catalogue.dao;

import com.restaurant.catalogue.model.CategorieProduit;
import com.restaurant.catalogue.model.Produit;
import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.core.PageResult;
import java.util.List;
import java.util.Optional;

public class ProduitDao extends GenericDao<Produit, Long> implements ProduitRepository {
    private static final String JOINTURE = """
            FROM produit p JOIN categorie_produit c ON c.id = p.categorie_id AND c.type = p.categorie
            """;
    private static final String SELECT = "SELECT p.*, c.nom AS categorie_nom, c.actif AS categorie_active " + JOINTURE;
    private final RecetteDao recettes;
    private final PromotionProduitDao promotions;
    private static final String FILTRES = """
            WHERE (? IS NULL OR p.categorie = ?)
              AND (? IS NULL OR p.categorie_id = ?)
              AND (? IS NULL OR (p.disponible_manuellement AND c.actif) = ?)
              AND (? IS NULL OR p.nom LIKE ? ESCAPE '!' OR p.description LIKE ? ESCAPE '!')
              AND (? IS NULL OR p.est_special = ?)
            """ + " AND (? IS NULL OR ((" + PromotionProduitDao.ACTUELLE + ") > 0) = ?) ";

    public ProduitDao(Database db) {
        super(db, "produit", rs -> new Produit(
                rs.getLong("id"), rs.getString("nom"), rs.getString("description"),
                rs.getBigDecimal("prix_unitaire"),
                CategorieProduit.valueOf(rs.getString("categorie")),
                rs.getBoolean("disponible_manuellement"),
                rs.getInt("temps_preparation_estime_min"),
                rs.getString("image_url"), rs.getLong("categorie_id"),
                rs.getString("categorie_nom"), rs.getBoolean("categorie_active"), false,
                rs.getBoolean("est_special"), null, null, null, List.of(), 1, 1, List.of()));
        recettes = new RecetteDao(db);
        promotions = new PromotionProduitDao(db);
    }

    @Override public Optional<Produit> findById(Long id) {
        return db.inTransaction(() -> avecRecettes(query(SELECT + " WHERE p.id = ?", id)).stream().findFirst());
    }

    @Override public List<Produit> findAll() {
        return db.inTransaction(() -> avecRecettes(query(SELECT + " ORDER BY p.nom, p.id")));
    }

    // Inclut les favoris devenus indisponibles, pour pouvoir les retirer.
    public List<Produit> listerFavoris(long clientId) {
        return db.inTransaction(() -> avecRecettes(query(SELECT + """
                JOIN favori_client f ON f.produit_id = p.id
                WHERE f.client_id = ?
                ORDER BY f.date_ajout DESC, p.id DESC
                """, clientId)));
    }

    @Override public Optional<Produit> lockById(long id) {
        // Verrouille le produit et sa catégorie pour la vérification de disponibilité.
        return queryOne(SELECT + " WHERE p.id = ? FOR UPDATE", id).map(p -> {
            var r = promotions.verrouiller(id);
            return p.avecCatalogue(p.estSpecial(), r.configuree(), r.quantiteConfiguree(), r.offres(),
                    recettes.lire(List.of(id)).getOrDefault(id, List.of()));
        });
    }

    @Override public PageResult<Produit> rechercher(String q, CategorieProduit categorie,
                                                    Long categorieId, Boolean disponible, Boolean special, Boolean promotion,
                                                    int page, int taille) {
        String type = categorie == null ? null : categorie.name();
        String like = q == null ? null : "%" + q.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
        long offset = ((long) page - 1) * taille;
        Object[] filtres = {type, type, categorieId, categorieId, disponible, disponible, like, like, like, special, special, promotion, promotion};

        return db.inTransaction(() -> {
            long total = compter(filtres);
            var params = java.util.Arrays.copyOf(filtres, filtres.length + 2);
            params[filtres.length] = taille;
            params[filtres.length + 1] = offset;
            var produits = query(SELECT + FILTRES + " ORDER BY p.nom, p.id LIMIT ? OFFSET ?", params);
            return new PageResult<>(avecRecettes(produits), page, taille, total);
        });
    }

    @Override public List<Produit> tendances(int limite) {
        return db.inTransaction(() -> avecRecettes(query(SELECT + """
                JOIN (
                    SELECT lc.produit_id, SUM(lc.quantite) AS unites
                    FROM ligne_commande lc JOIN commande cmd ON cmd.id = lc.commande_id
                    WHERE cmd.statut = 'TERMINEE' AND cmd.date_creation >= TIMESTAMPADD(DAY, -30, CURRENT_TIMESTAMP)
                      AND cmd.date_creation <= CURRENT_TIMESTAMP
                      AND lc.statut_preparation <> 'ANNULEE'
                    GROUP BY lc.produit_id
                ) ventes ON ventes.produit_id = p.id
                WHERE p.disponible_manuellement = TRUE AND c.actif = TRUE
                ORDER BY ventes.unites DESC, p.id DESC LIMIT ?
                """, limite)));
    }

    // Une modification d'un produit ne réinitialise jamais sa date de création.
    @Override public List<Produit> nouveautes(int limite) {
        return db.inTransaction(() -> avecRecettes(query(SELECT + """
                WHERE p.disponible_manuellement = TRUE AND c.actif = TRUE
                  AND p.date_creation > TIMESTAMPADD(DAY, -7, CURRENT_TIMESTAMP)
                  AND p.date_creation <= CURRENT_TIMESTAMP
                ORDER BY p.date_creation DESC, p.id DESC LIMIT ?
                """, limite)));
    }

    private List<Produit> avecRecettes(List<Produit> liste) {
        var ids = liste.stream().map(Produit::id).toList();
        var lignes = recettes.lire(ids);
        var remises = promotions.lire(ids, false);
        return liste.stream().map(p -> {
            var r = remises.getOrDefault(p.id(), PromotionProduitDao.Remises.VIDE);
            return p.avecCatalogue(p.estSpecial(), r.configuree(), r.quantiteConfiguree(), r.offres(),
                    lignes.getOrDefault(p.id(), List.of()));
        }).toList();
    }

    private long compter(Object[] params) {
        return db.withConnection(c -> {
            try (var ps = c.prepareStatement("SELECT COUNT(*) " + JOINTURE + FILTRES)) {
                for (int i = 0; i < params.length; i++) ps.setObject(i + 1, params[i]);
                try (var rs = ps.executeQuery()) {
                    rs.next();
                    return rs.getLong(1);
                }
            }
        });
    }

    @Override public long creer(Produit p) {
        return insert("""
                INSERT INTO produit (nom, description, prix_unitaire, categorie, categorie_id,
                    disponible_manuellement, temps_preparation_estime_min, image_url, est_special)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, p.nom(), p.description(), p.prixUnitaire(), p.categorie().name(),
                p.categorieId(), p.disponibleManuellement(), p.tempsPreparationEstimeMin(), p.imageUrl(), p.estSpecial());
    }

    @Override public void modifier(Produit p) {
        update("""
                UPDATE produit SET nom = ?, description = ?, prix_unitaire = ?, categorie = ?,
                    categorie_id = ?, disponible_manuellement = ?, temps_preparation_estime_min = ?, image_url = ?, est_special = ?
                WHERE id = ?
                """, p.nom(), p.description(), p.prixUnitaire(), p.categorie().name(),
                p.categorieId(), p.disponibleManuellement(), p.tempsPreparationEstimeMin(), p.imageUrl(), p.estSpecial(), p.id());
    }

    @Override public void changerDisponibilite(long id, boolean disponible) {
        update("UPDATE produit SET disponible_manuellement = ? WHERE id = ?", disponible, id);
    }
    @Override public void changerImage(long id, String imageUrl) {
        update("UPDATE produit SET image_url = ? WHERE id = ?", imageUrl, id);
    }
}
