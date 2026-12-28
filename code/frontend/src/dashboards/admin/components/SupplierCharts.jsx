import { useDashboardPreferences } from "../../shared/dashboardPreferences";

import {
  ChartPanel,
  AdminBarChart,
  AdminDonutChart,
  formatChartMoney,
} from "./AdminCharts";

const STATUS_CONFIG = {
  BROUILLON: {
    name: "Brouillon",
    color: "#94A3B8",
  },
  ENVOYEE: {
    name: "Envoyée",
    color: "#3B82F6",
  },
  PARTIELLEMENT_RECUE: {
    name: "Partiellement reçue",
    color: "#F4B942",
  },
  RECUE: {
    name: "Reçue",
    color: "#22A06B",
  },
  ANNULEE: {
    name: "Annulée",
    color: "#C03221",
  },
};

function number(value) {
  const result = Number(value);

  return Number.isFinite(result)
    ? result
    : 0;
}

export default function SupplierCharts({
  fournisseurs = [],
  commandes = [],
}) {
  const showCharts = useDashboardPreferences()?.showCharts !== false;
  const statusData = Object.entries(
    STATUS_CONFIG,
  ).map(([key, config]) => ({
    name: config.name,
    color: config.color,
    value: commandes.filter(
      (commande) => commande.statut === key,
    ).length,
  }));

  const transmittedOrders = commandes.filter(
    (commande) => commande.invitation,
  );

  const accepted = transmittedOrders.filter(
    (commande) =>
      commande.invitation.decision === "ACCEPTEE",
  ).length;

  const refused = transmittedOrders.filter(
    (commande) =>
      commande.invitation.decision === "REFUSEE",
  ).length;

  const pending = transmittedOrders.filter(
    (commande) =>
      commande.invitation.decision === "EN_ATTENTE",
  ).length;

  const decisionsData = [
    {
      name: "Acceptées",
      value: accepted,
      color: "#22A06B",
    },
    {
      name: "Refusées",
      value: refused,
      color: "#C03221",
    },
    {
      name: "En attente",
      value: pending,
      color: "#F4B942",
    },
  ];

  const answered = accepted + refused;

  const acceptanceRate =
    answered > 0
      ? (accepted / answered) * 100
      : 0;

  const validOrders = commandes.filter(
    (commande) =>
      commande.statut !== "ANNULEE" &&
      commande.statut !== "BROUILLON" &&
      commande.invitation?.decision !== "REFUSEE",
  );

  const supplierAmounts = fournisseurs
    .map((fournisseur) => {
      const orders = validOrders.filter(
        (commande) =>
          String(commande.fournisseurId) ===
          String(fournisseur.id),
      );

      return {
        name: fournisseur.raisonSociale,

        montant: orders.reduce(
          (total, commande) =>
            total + number(commande.montantTotal),
          0,
        ),

        commandes: orders.length,
      };
    })
    .filter((item) => item.commandes > 0)
    .sort((a, b) => b.montant - a.montant);

  const deliveryData = fournisseurs
    .filter(
      (fournisseur) =>
        fournisseur.delaiLivraisonJours != null,
    )
    .map((fournisseur) => ({
      name: fournisseur.raisonSociale,

      delai: number(
        fournisseur.delaiLivraisonJours,
      ),
    }))
    .sort((a, b) => a.delai - b.delai);

  const totalAmount = validOrders.reduce(
    (total, commande) =>
      total + number(commande.montantTotal),
    0,
  );

  const received = commandes.filter(
    (commande) => commande.statut === "RECUE",
  ).length;

  const partial = commandes.filter(
    (commande) =>
      commande.statut === "PARTIELLEMENT_RECUE",
  ).length;

  return (
    <section className="min-w-0 space-y-5">
      <div>
        <h2 className="text-lg font-bold text-platelio-dark">
          Analyse des approvisionnements
        </h2>
        <p className="mt-1 text-sm text-platelio-muted">
          Commandes correspondant aux filtres sélectionnés.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-platelio-panel bg-white p-5 shadow-sm">
          <p className="text-sm text-platelio-muted">
            Montant des bons transmis
          </p>
          <p className="mt-2 text-2xl font-extrabold text-platelio-primary">
            {formatChartMoney(totalAmount)}
          </p>
          <p className="mt-1 text-xs text-platelio-muted">
            Hors brouillons, annulations et refus
          </p>
        </div>
        <div className="rounded-2xl border border-platelio-panel bg-white p-5 shadow-sm">
          <p className="text-sm text-platelio-muted">
            Commandes reçues
          </p>
          <p className="mt-2 text-2xl font-extrabold text-emerald-600">
            {received}
          </p>
          <p className="mt-1 text-xs text-platelio-muted">
            Réception complète
          </p>
        </div>
        <div className="rounded-2xl border border-platelio-panel bg-white p-5 shadow-sm">
          <p className="text-sm text-platelio-muted">
            Réceptions partielles
          </p>
          <p className="mt-2 text-2xl font-extrabold text-amber-600">
            {partial}
          </p>
          <p className="mt-1 text-xs text-platelio-muted">
            Livraison à compléter
          </p>
        </div>
        <div className="rounded-2xl border border-platelio-panel bg-white p-5 shadow-sm">
          <p className="text-sm text-platelio-muted">
            Taux d’acceptation
          </p>
          <p className="mt-2 text-2xl font-extrabold text-platelio-primary">
            {answered > 0
              ? `${acceptanceRate.toFixed(1)} %`
              : "—"}
          </p>
          <p className="mt-1 text-xs text-platelio-muted">
            Parmi les réponses reçues
          </p>
        </div>
      </div>
      {showCharts && <>
        <div className="grid gap-5 xl:grid-cols-2">
          <ChartPanel
            title="État des commandes"
            description="Répartition des bons selon leur statut"
          >
            <AdminDonutChart data={statusData} />
          </ChartPanel>
          <ChartPanel
            title="Réponses des fournisseurs"
            description="Décisions enregistrées après transmission des bons"
          >
            <AdminDonutChart data={decisionsData} />
          </ChartPanel>
        </div>
        <ChartPanel
          title="Montants par fournisseur"
          description="Valeur des bons transmis hors annulations et refus (hors paiements)."
        >
          <AdminBarChart
            data={supplierAmounts}
            xKey="name"
            height={320}
            formatter={formatChartMoney}
            series={[
            {
              key: "montant",
              label: "Montant des bons",
              color: "#FF6B26",
            },
          ]}
          />
        </ChartPanel>
        <div className="grid gap-5 xl:grid-cols-2">
          <ChartPanel
            title="Commandes par fournisseur"
            description="Nombre de bons transmis par fournisseur"
          >
            <AdminBarChart
              data={supplierAmounts}
              xKey="name"
              series={[
              {
                key: "commandes",
                label: "Commandes",
                color: "#FF6B26",
              },
            ]}
            />
          </ChartPanel>
          <ChartPanel
            title="Délais de livraison prévus"
            description="Délais prévus par fournisseur"
          >
            <AdminBarChart
              data={deliveryData}
              xKey="name"
              formatter={(value) =>
              `${value} jour(s)`
            }
              series={[
              {
                key: "delai",
                label: "Délai prévu",
                color: "#F4B942",
              },
            ]}
            />
          </ChartPanel>
        </div>
      </>}
    </section>
  );
}
