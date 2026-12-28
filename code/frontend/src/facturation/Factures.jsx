import QrSearch from "../components/QrSearch";
import { useCallback, useState } from "react";
import { Eye, FileText, RefreshCw } from "lucide-react";
import {
  factureApi,
  STATUT_FACTURES,
  STATUT_FACTURE_LABELS,
} from "./factureApi";
import FactureDetailModal, { FactureStatusBadge } from "./FactureDetailModal";
import { useAuth } from "../context/AuthContext";
import { formatPrice } from "../client/cart";
import useRequest from "../dashboards/admin/hooks/useRequest";
import { formatDate } from "../dashboards/admin/utils";
import {
  ErrorNotice,
  Field,
  Loading,
  PageHeading,
  Pagination,
  Panel,
  SuccessNotice,
} from "../dashboards/admin/components/AdminUI";
import { DataTable } from "../dashboards/shared/DataExplorer";
import PeriodFilter from "../dashboards/shared/PeriodFilter";
import { inputStyle, secondaryButton } from "../dashboards/admin/styles";

const EMPTY_PERIOD = { debut: "", fin: "" };

export default function Factures() {
  const { user } = useAuth() || {};
  const role = user?.role;

  const [statut, setStatut] = useState("");
  const [period, setPeriod] = useState(EMPTY_PERIOD);
  const [page, setPage] = useState(1);
  const [taille, setTaille] = useState(20);
  const [selectedId, setSelectedId] = useState(null);
  const [success, setSuccess] = useState("");

  const load = useCallback(
    (signal) =>
      factureApi.list(
        {
          page,
          taille,
          ...(statut ? { statut } : {}),
          ...(period.debut ? { debut: period.debut } : {}),
          ...(period.fin ? { fin: period.fin } : {}),
        },
        signal,
      ),
    [page, taille, statut, period.debut, period.fin],
  );
  const req = useRequest(load);
  const data = req.data;
  const rows = data?.elements || [];

  const columns = [
    {
      label: "N° Facture",
      key: "numeroFacture",
      render: (f) => (
        <button
          type="button"
          className="text-left font-bold text-platelio-primary hover:underline"
          onClick={() => setSelectedId(f.id)}
        >
          {f.numeroFacture}
        </button>
      ),
    },
    {
      label: "Date d’émission",
      value: (f) => formatDate(f.dateEmission, true),
    },
    {
      label: "Commande",
      value: (f) => `#${f.commandeId}`,
    },
    {
      label: "Statut",
      value: (f) => STATUT_FACTURE_LABELS[f.statut] || f.statut,
      render: (f) => <FactureStatusBadge statut={f.statut} />,
    },
    {
      label: "Sous-total (DH)",
      value: (f) => Number(f.sousTotal ?? 0).toFixed(2),
      render: (f) => <span className="whitespace-nowrap">{formatPrice(f.sousTotal)}</span>,
    },
    {
      label: "Remises (DH)",
      value: (f) => Number(f.montantRemises ?? 0).toFixed(2),
      render: (f) => (
        <span className="whitespace-nowrap text-emerald-700">
          {Number(f.montantRemises) > 0 ? `-${formatPrice(f.montantRemises)}` : "—"}
        </span>
      ),
    },
    {
      label: "Net à payer (DH)",
      value: (f) => Number(f.montantNetAPayer ?? 0).toFixed(2),
      render: (f) => (
        <strong className="whitespace-nowrap text-platelio-primary">
          {formatPrice(f.montantNetAPayer)}
        </strong>
      ),
    },
    {
      label: "Payé (DH)",
      value: (f) => Number(f.montantPaye ?? 0).toFixed(2),
      render: (f) => <span className="whitespace-nowrap">{formatPrice(f.montantPaye)}</span>,
    },
    {
      label: "Reste (DH)",
      value: (f) =>
        Math.max(0, Number(f.montantNetAPayer) - Number(f.montantPaye)).toFixed(2),
      render: (f) => {
        const reste = Math.max(
          0,
          Number(f.montantNetAPayer) - Number(f.montantPaye),
        );
        return (
          <strong
            className={`whitespace-nowrap ${
              reste > 0 ? "text-amber-700" : "text-emerald-700"
            }`}
          >
            {formatPrice(reste)}
          </strong>
        );
      },
    },
  ];

  function handlePeriodChange(next) {
    setPeriod(next);
    setPage(1);
  }

  function resetFilters() {
    setStatut("");
    setPeriod(EMPTY_PERIOD);
    setPage(1);
  }

  return (
    <section className="min-w-0 space-y-5">
      <PageHeading
        title="Factures et paiements"
        description="Consultez les factures générées, appliquez les promotions globales, enregistrez les paiements et gérez les remboursements."
      >
        <button type="button" className={secondaryButton} onClick={req.refresh}>
          <RefreshCw size={17} /> Actualiser
        </button>
      </PageHeading>
      <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
      <QrSearch
        placeholder="Scanner une facture ou une addition"
        onScan={async ref=>{
        const detail=await factureApi.byReference(ref);
        setSelectedId(detail.facture.id);
      }}
      />
      <Panel title="Filtres">
        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[200px]">
              <Field label="Statut de la facture">
                <select
                  className={inputStyle}
                  value={statut}
                  onChange={(e) => {
                    setStatut(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Tous les statuts</option>
                  {STATUT_FACTURES.map((s) => (
                    <option key={s} value={s}>
                      {STATUT_FACTURE_LABELS[s]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="min-w-[120px]">
              <Field label="Lignes / page (API)">
                <select
                  className={inputStyle}
                  value={taille}
                  onChange={(e) => {
                    setTaille(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  {[10, 20, 50, 100].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <button
              type="button"
              className={secondaryButton}
              onClick={resetFilters}
            >
              Réinitialiser
            </button>
          </div>
          <PeriodFilter
            key={`${period.debut}:${period.fin}`}
            value={period}
            onChange={handlePeriodChange}
          />
        </div>
      </Panel>
      <ErrorNotice message={req.error} retry={req.refresh} />
      <Panel
        title="Liste des factures"
        action={
          data && (
            <span
              className="inline-flex items-center gap-1.5 rounded-xl bg-platelio-accent-soft px-3 py-1.5 text-xs font-bold text-platelio-primary"
            >
              <FileText size={14} /> {data.total} facture(s)
            </span>
          )
        }
      >
        {req.loading ? (
          <Loading />
        ) : (
          <>
            <DataTable
              rows={rows}
              columns={columns}
              defaultSize={taille}
              sizes={[10, 20, 50, 100]}
              exportName={`factures-page-${page}`}
              placeholder="N° facture, commande, statut, montant…"
              empty="Aucune facture ne correspond aux filtres sélectionnés."
              actions={(f) => (
                <button
                  type="button"
                  className={secondaryButton}
                  onClick={() => setSelectedId(f.id)}
                >
                  <Eye size={16} /> Détails
                </button>
              )}
            />
            {data && data.total > 0 && <Pagination data={data} onPage={setPage} />}
          </>
        )}
      </Panel>
      {selectedId !== null && (
        <FactureDetailModal
          key={selectedId}
          factureId={selectedId}
          role={role}
          onClose={() => setSelectedId(null)}
          onChanged={() => {
            setSuccess("Facture mise à jour.");
            req.refresh();
          }}
        />
      )}
    </section>
  );
}
