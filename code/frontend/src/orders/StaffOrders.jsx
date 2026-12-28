import QrSearch from "../components/QrSearch";
import { factureApi } from "../facturation/factureApi";
import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { Archive, ClipboardList, Plus, RefreshCw, Truck, ChevronRight, Wallet } from "lucide-react";
import { staffOrders } from "./orderApi";
import useOrderPoll from "./useOrderPoll";
import OrderStatus from "./OrderStatus";
import OrderDetail from "./OrderDetail";
import StaffOrderActions from "./StaffOrderActions";
import { TextSearch } from "../dashboards/shared/DataExplorer";
import { allPages, downloadCsv } from "../dashboards/shared/dataTools";
import NumberedPagination from "./NumberedPagination";
import EncaisserCommande from "../caisse/EncaisserCommande";
import { labels, modes, orderStatuses, deliveryStatuses, dateOrder } from "./orderStatusUtils.js";
import { formatPrice } from "../client/cart";
import { STAFF_ROUTES } from "../routers/routePaths";
import Modal from "../components/Modal";
import { Empty, ErrorNotice, Field, Loading, PageHeading, Panel, SuccessNotice } from "../dashboards/admin/components/AdminUI";
import { inputStyle, primaryButton, secondaryButton, panelStyle } from "../dashboards/admin/styles";

const copy = {
  RESPONSABLE: ["Suivi des commandes", "Toutes les commandes en cours, leur progression et les affectations."],
  CAISSIER: ["Commandes en cours", "Confirmez les commandes à emporter et les livraisons."],
  SERVEUR: ["Commandes en salle", "Suivez les commandes sur place et confirmez leur remise à table."],
  CUISINIER: ["File de préparation", "Les commandes confirmées par la salle ou la caisse arrivent ici."],
  LIVREUR: ["Mes livraisons", "Retrouvez les livraisons assignées et signalez leur progression."],
};

export default function StaffOrders({ role, archive = false, served = false }) {
  const driver = role === "LIVREUR";
  const cashier = role === "CAISSIER";
  const ListIcon = archive ? Archive : driver ? Truck : ClipboardList;
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState("");
  const [mode, setMode] = useState("");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState("");

  const fetchPage = useCallback((p, taille, signal) => {
    const statut = archive ? "TERMINEE" : served ? "SERVIE" : status;
    const params = {
      page: p,
      taille,
      ordre: driver ? "asc" : "desc",
      ...(search ? { q: search } : {}),
      ...(!archive ? { actives: true } : {}),
      ...(statut ? { statut } : {}),
    };
    return driver
      ? staffOrders.deliveries(params, signal)
      : staffOrders.list({ ...params, ...(mode ? { mode } : {}) }, signal);
  }, [archive, served, driver, status, mode, search]);

  const load = useCallback(async (signal) => {
    const data = await fetchPage(page, 9, signal);
    const last = Math.max(1, Math.ceil(data.total / 9));
    if (page > last && !signal.aborted) setPage(last);
    return data;
  }, [fetchPage, page]);

  const loadDetail = useCallback((signal) => staffOrders.detail(selected, signal), [selected]);
  const list = useOrderPoll(load);
  const detail = useOrderPoll(loadDetail, selected !== null);
  const refresh = () => {
    list.refresh();
    detail.refresh();
  };
  const order = detail.data;
  const reset = () => {
    setPage(1);
    setSelected(null);
  };
  const filters = driver ? deliveryStatuses : orderStatuses.filter((s) => s !== "TERMINEE");
  const title = archive ? "Archives des commandes" : served ? "Commandes servies" : copy[role][0];
  const description = archive
    ? "Commandes terminées. Les recettes vérifiées sont disponibles dans Caisse et recettes."
    : served
      ? "Les commandes sur place et à emporter remises au client, à encaisser."
      : copy[role][1];

  function encaissementSaved(recu) {
    setSuccess(`Encaissement #${recu.id} enregistré : ${formatPrice(recu.montant)}. Commande archivée.`);
    setSelected(null);
    list.refresh();
  }

  async function exportOrders() {
    if (exporting) return;
    setExporting(true);
    setExportError("");
    try {
      const rows = await allPages((p, signal) => fetchPage(p, 100, signal));
      downloadCsv(archive ? "archives-commandes" : "commandes", rows, [
        { label: "Référence", key: "numeroUnique" },
        { label: "Date de création", key: "dateCreation" },
        { label: "Mode de consommation", value: (r) => modes[r.modeConsommation] },
        { label: "Statut", value: (r) => labels[r.statut] },
        { label: "Montant total (DH)", key: "montantTotal" },
      ]);
    } catch (e) {
      setExportError(e.response?.data?.message || e.message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="min-w-0 space-y-5">
      <PageHeading title={title} description={description}>
        <div className="flex flex-wrap gap-2">
          {role === "SERVEUR" && !archive && !served && (
            <Link to={STAFF_ROUTES.SERVEUR.NEW_ORDER} className={primaryButton}>
              <Plus size={17} /> Nouvelle commande
            </Link>
          )}
          <button type="button" className={secondaryButton} onClick={refresh}>
            <RefreshCw size={17} className={list.refreshing ? "animate-spin" : ""} /> Actualiser
          </button>
        </div>
      </PageHeading>
      {(cashier||role==="RESPONSABLE")&&<QrSearch
        placeholder="Scanner l’addition ou la facture"
        onScan={async ref=>{
        const data=await factureApi.byReference(ref);
        setQuery(data.numeroCommande);
        setSearch(data.numeroCommande);
        setPage(1);
        setSelected(data.facture.commandeId);
      }}
      />}
      <ErrorNotice message={exportError} />
      <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
      <Panel>
        <form
          className="flex flex-wrap items-end gap-3 p-4 sm:p-5"
          onSubmit={(e) => {
          e.preventDefault();
          setSearch(query.trim());
          reset();
        }}
        >
          <TextSearch
            value={query}
            onChange={(v) => {
            setQuery(v);
            if (!v) {
            setSearch("");
            reset();
          }
          }}
            placeholder={driver ? "Commande, livraison, adresse…" : "Référence, date, table, montant…"}
          />
          <button type="submit" className={secondaryButton}>Rechercher</button>
          {!archive && !served && (
            <div className="min-w-[150px] flex-1">
              <Field label="Statut">
                <select
                  className={inputStyle}
                  value={status}
                  onChange={(e) => {
                  setStatus(e.target.value);
                  reset();
                }}
                >
                  <option value="">Toutes les commandes actives</option>
                  {filters.map((s) => <option key={s} value={s}>{labels[s]}</option>)}
                </select>
              </Field>
            </div>
          )}
          {!driver && role !== "SERVEUR" && (
            <div className="min-w-[150px] flex-1">
              <Field label="Mode de consommation">
                <select
                  className={inputStyle}
                  value={mode}
                  onChange={(e) => {
                  setMode(e.target.value);
                  reset();
                }}
                >
                  <option value="">Tous les modes</option>
                  {Object.entries(modes).filter(([m]) => !served || m !== "LIVRAISON").map(([m, label]) => <option key={m} value={m}>
                    {label}
                  </option>)}
                </select>
              </Field>
            </div>
          )}
          {list.data && <span
            className="rounded-xl bg-platelio-accent-soft px-4 py-3 text-sm font-bold text-platelio-primary"
          >{list.data.total} résultat(s)</span>}
          {(role === "RESPONSABLE" || cashier) && (
            <button
              type="button"
              className={secondaryButton}
              disabled={exporting || !list.data?.total}
              onClick={exportOrders}
            >
              {exporting ? "Export…" : "CSV"}
            </button>
          )}
        </form>
        {cashier && !archive && !served && (
          <div className="flex flex-wrap gap-2 border-t border-platelio-border px-4 py-3 sm:px-5">
            <Link to={STAFF_ROUTES.CAISSIER.SERVIES} className={secondaryButton}><Wallet size={17} /> Servies à encaisser</Link>
            <Link to={STAFF_ROUTES.CAISSIER.REMISES} className={secondaryButton}><Truck size={17} /> Remises des livreurs</Link>
          </div>
        )}
      </Panel>
      {list.data && <ErrorNotice message={list.error} retry={list.refresh} />}
      {list.loading ? <Panel><Loading /></Panel> : !list.data && list.error ? (
        <ErrorNotice state message={list.error} retry={list.refresh} />
      ) : !(list.data?.elements?.length) ? (
        <Panel>
          <Empty
            icon={ListIcon}
            title={driver ? "Aucune livraison" : "Aucune commande"}
            description="Aucun résultat pour les filtres sélectionnés."
          />
        </Panel>
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.data.elements.map((row) => {
            const id = driver ? row.commandeId : row.id;
            return (
              <button
                type="button"
                key={row.id}
                onClick={() => setSelected(id)}
                className={`${panelStyle} flex h-[210px] min-w-0 flex-col gap-2 p-4 text-left transition hover:border-platelio-peach focus-visible:outline focus-visible:outline-2 focus-visible:outline-platelio-primary sm:p-5`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-platelio-muted">
                    {driver ? "Livraison #" + row.id : dateOrder(row.dateCreation)}
                  </span>
                  <OrderStatus status={row.statut} appearance="staff" />
                </div>
                <strong className="line-clamp-2 break-all text-base">
                  {driver ? "Commande #" + id : row.numeroUnique}
                </strong>
                <div className="min-w-0 overflow-y-auto break-words text-sm text-platelio-muted">
                  {driver ? row.adresseLivraison : modes[row.modeConsommation] + (row.tableId ? " · Table #" + row.tableId : "")}
                </div>
                {!driver && <strong className="text-xl text-platelio-primary">
                  {formatPrice(row.montantTotal)}
                </strong>}
                <div
                  className="mt-auto flex shrink-0 items-center justify-between border-t border-platelio-border pt-3 text-sm font-bold text-platelio-primary"
                >
                  Voir la commande <ChevronRight size={18} />
                </div>
              </button>
            );
          })}
        </div>
      )}
      <NumberedPagination data={list.data} onPage={setPage} />
      {selected !== null && (
        <Modal
          title="Détail et suivi"
          appearance="admin"
          wide
          busy={busy}
          onClose={() => setSelected(null)}
        >
          {detail.loading ? <Loading /> : (
            <div className="space-y-4 p-4 sm:p-6">
              <ErrorNotice state={!order} contained message={detail.error} retry={detail.refresh} />
              {order && (
                <OrderDetail
                  order={order}
                  appearance="staff"
                  canViewFacture={["RESPONSABLE", "CAISSIER", "SERVEUR"].includes(role)}
                  userRole={role}
                  onFactureChanged={refresh}
                >
                  {!archive && (
                    <>
                      <StaffOrderActions
                        key={`actions-${selected}`}
                        order={order}
                        role={role}
                        onChanged={refresh}
                        disabled={Boolean(detail.error) || detail.refreshing}
                      />
                      {cashier && order.statut === "SERVIE" && order.modeConsommation !== "LIVRAISON" && (
                        <EncaisserCommande
                          key={`encaisser-${selected}`}
                          order={order}
                          disabled={Boolean(detail.error) || detail.refreshing}
                          onBusy={setBusy}
                          onSaved={encaissementSaved}
                        />
                      )}
                      {cashier && order.statut === "LIVREE" && (
                        <Link className={secondaryButton} to={STAFF_ROUTES.CAISSIER.REMISES}>
                          <Truck size={17} /> Encaisser la remise du livreur
                        </Link>
                      )}
                    </>
                  )}
                </OrderDetail>
              )}
              {!order && !detail.error && <Empty contained icon={ListIcon} title="Commande introuvable" />}
            </div>
          )}
        </Modal>
      )}
    </section>
  );
}
