package com.restaurant.reporting.handler;

import com.restaurant.core.Context;
import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.reporting.service.ServiceReporting;
import java.time.LocalDate;

public class ReportingHandler {
    @FunctionalInterface
    private interface Rapport {
        Object produire(LocalDate debut, LocalDate fin, Context c) throws Exception;
    }

    private final Router router;

    public ReportingHandler(Router router, ServiceReporting s) {
        this.router = router;
        rapport("/api/reporting/ventes/produits", (d, f, c) -> s.ventesParProduit(d, f));
        rapport("/api/reporting/ventes/categories", (d, f, c) -> s.ventesParCategorie(d, f));
        rapport("/api/reporting/commandes/modes", (d, f, c) -> s.commandesParMode(d, f));
        rapport("/api/reporting/paiements/modes", (d, f, c) -> s.paiementsParMode(d, f));
        rapport("/api/reporting/produits/top", (d, f, c) -> s.topProduits(d, f, ReportingParams.limite(c)));
        rapport("/api/reporting/produits/flop", (d, f, c) -> s.flopProduits(d, f, ReportingParams.limite(c)));
        rapport("/api/reporting/activite/periodes", (d, f, c) -> s.activiteParHeure(d, f));
        rapport("/api/reporting/ingredients/consommation", (d, f, c) -> s.consommationIngredients(d, f, ReportingParams.limite(c)));
        rapport("/api/reporting/employes/performances", (d, f, c) -> s.performancesEmployes(d, f));
        rapport("/api/reporting/delais/preparation", (d, f, c) -> s.delaiPreparation(d, f));
        rapport("/api/reporting/delais/livraison", (d, f, c) -> s.delaiLivraison(d, f));
        rapport("/api/reporting/commandes/taux-annulation", (d, f, c) -> s.tauxAnnulation(d, f));
        rapport("/api/reporting/approvisionnement/depenses", (d, f, c) -> s.depensesApprovisionnement(d, f));
        rapport("/api/reporting/marges", (d, f, c) -> s.marges(d, f));
    }

    /** Chaque rapport reçoit la période (?debut=&fin=, 30 derniers jours par défaut). */
    private void rapport(String chemin, Rapport rapport) {
        router.get(chemin, Role.RESPONSABLE, c -> {
            LocalDate fin = ReportingParams.date(c, "fin", LocalDate.now());
            c.json(rapport.produire(ReportingParams.date(c, "debut", fin.minusDays(30)), fin, c));
        });
    }
}
