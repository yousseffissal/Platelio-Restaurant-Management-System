import { useCallback, useState } from "react";
import { ClipboardList, RefreshCw, Truck } from "lucide-react";
import { staffOrders } from "./orderApi";
import useOrderPoll from "./useOrderPoll";
import OrderStatus from "./OrderStatus";
import OrderDetail from "./OrderDetail";
import OrderLayout from "./OrderLayout";
import StaffOrderActions from "./StaffOrderActions";
import { labels, modes, orderStatuses, deliveryStatuses, dateOrder } from "./orderStatusUtils.js";
import { formatPrice } from "../client/cart";
import {
  Empty, ErrorNotice, Field, Loading, PageHeading, Pagination, Panel,
} from "../dashboards/admin/components/AdminUI";
import { inputStyle, secondaryButton } from "../dashboards/admin/styles";

const copy = {
  RESPONSABLE: ["Suivi des commandes", "Toutes les commandes, leur progression et l’affectation des livraisons."],
  CAISSIER: ["Commandes & encaissement", "Confirmez les commandes à emporter et les livraisons, puis clôturez toutes les commandes servies ou livrées."],
  SERVEUR: ["Commandes en salle", "Suivez les commandes sur place et confirmez leur remise à table."],
  CUISINIER: ["File de préparation", "Les commandes confirmées par la salle ou la caisse arrivent ici."],
  LIVREUR: ["Mes livraisons", "Retrouvez les livraisons qui vous sont assignées et signalez leur progression."],
};

export default function StaffOrders({ role }) {
  const driver = role === "LIVREUR";
  const ListIcon = driver ? Truck : ClipboardList;
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState("");
  const [mode, setMode] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback((signal) => {
    const params = { page, taille: 20, ...(status ? { statut: status } : {}) };
    if (driver) return staffOrders.deliveries(params, signal);
    return staffOrders.list({ ...params, ...(mode ? { mode } : {}) }, signal);
  }, [driver, page, status, mode]);

  const loadDetail = useCallback((signal) => staffOrders.detail(selected, signal), [selected]);
  const list = useOrderPoll(load);
  const detail = useOrderPoll(loadDetail, Boolean(selected));
  const rows = list.data?.elements || [];
  const refresh = () => { list.refresh(); detail.refresh(); };
  const reset = () => { setPage(1); setSelected(null); };
  const changeStatus = (next) => {
    setStatus(next);
    reset();
  };

  return (
    <OrderLayout
      selectedId={selected}
      onBack={() => setSelected(null)}
      listKey={`${page}:${status}:${mode}`}
      heading={
        <PageHeading title={copy[role][0]} description={copy[role][1]}>
          <button type="button" className={secondaryButton} onClick={refresh}>
            <RefreshCw size={17} className={list.refreshing ? "animate-spin" : ""} /> Actualiser
          </button>
        </PageHeading>
      }
      filters={
        <Panel>
          {role === "CAISSIER" && (
            <div role="group" aria-label="Filtres rapides de caisse" className="flex flex-wrap gap-2 border-b border-platelio-border px-4 py-4 sm:px-5">
              {[
                { value: "", label: "Toutes" },
                { value: "EN_ATTENTE", label: "À confirmer" },
                { value: "SERVIE", label: "Servies à clôturer" },
                { value: "LIVREE", label: "Livrées à clôturer" },
              ].map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={status === value}
                  className={`${secondaryButton} ${status === value ? "!border-platelio-peach !bg-platelio-accent-soft !text-platelio-primary" : ""}`}
                  onClick={() => {
                    setMode("");
                    changeStatus(value);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-end gap-3 p-4 sm:p-5">
            <div className="min-w-[150px] flex-1">
              <Field label="Statut">
                <select value={status} onChange={(e) => changeStatus(e.target.value)} className={inputStyle}>
                  <option value="">Tous les statuts</option>
                  {(driver ? deliveryStatuses : orderStatuses.filter((s) => role !== "CUISINIER" || s !== "EN_ATTENTE"))
                    .map((s) => <option key={s} value={s}>{labels[s]}</option>)}
                </select>
              </Field>
            </div>
            {!driver && role !== "SERVEUR" && (
              <div className="min-w-[150px] flex-1">
                <Field label="Mode de consommation">
                  <select value={mode} onChange={(e) => { setMode(e.target.value); reset(); }} className={inputStyle}>
                    <option value="">Tous les modes</option>
                    {Object.entries(modes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </Field>
              </div>
            )}
            {list.data && (
              <div className="flex min-h-11 items-center rounded-xl bg-platelio-accent-soft px-3.5 text-sm font-bold text-platelio-primary">
                {list.data.total} résultat(s)
              </div>
            )}
          </div>
        </Panel>
      }
      listTitle={driver ? "Livraisons" : "Commandes"}
      listNotice={list.error ? <ErrorNotice message={list.error} retry={list.refresh} /> : null}
      list={list.loading ? <Loading /> : !rows.length ? (
          <Empty
            icon={ListIcon}
            title={list.data ? (driver ? "Aucune livraison" : "Aucune commande") : "Chargement impossible"}
            description={list.data ? "Aucun résultat pour les filtres sélectionnés." : "Actualisez la liste pour réessayer."}
          />
        ) : (
          <div className="space-y-2 p-3 sm:p-4">
            {rows.map((row) => {
              const id = driver ? row.commandeId : row.id;
              const active = selected === id;
              return (
                <button
                  type="button"
                  aria-pressed={active}
                  key={row.id}
                  onClick={() => setSelected(id)}
                  className={`block w-full min-w-0 rounded-2xl border p-3.5 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-platelio-primary sm:p-4 ${active ? "border-platelio-accent bg-platelio-accent-soft/40 ring-1 ring-platelio-accent" : "border-platelio-border bg-white hover:border-platelio-peach hover:bg-platelio-subtle"}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-platelio-muted">{driver ? "Livraison #" + row.id : dateOrder(row.dateCreation)}</span>
                    <OrderStatus status={row.statut} appearance="staff" />
                  </div>
                  <p className="mt-2 break-words text-sm font-extrabold">{driver ? "Commande #" + id : row.numeroUnique}</p>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 break-words text-platelio-muted">
                      {driver ? row.adresseLivraison : modes[row.modeConsommation] + (row.tableId ? " · Table #" + row.tableId : "")}
                    </span>
                    {!driver && <strong className="text-platelio-primary">{formatPrice(row.montantTotal)}</strong>}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      pagination={list.data && list.data.total > 20 ? (
        <Pagination data={list.data} onPage={(next) => { setPage(next); setSelected(null); }} />
      ) : null}
      detail={!selected ? (
        <Empty icon={ListIcon} title="Sélectionnez une commande" description="Ses articles, son statut et les actions disponibles apparaîtront ici." />
      ) : detail.loading ? <Loading /> : (
        <div className="space-y-4 p-4 sm:p-5">
          <ErrorNotice message={detail.error} retry={detail.refresh} />
          {detail.data ? (
            <OrderDetail order={detail.data} appearance="staff">
              <StaffOrderActions
                key={selected}
                order={detail.data}
                role={role}
                onChanged={refresh}
                disabled={Boolean(detail.error) || detail.refreshing}
              />
            </OrderDetail>
          ) : !detail.error && <Empty icon={ClipboardList} title="Commande introuvable" />}
        </div>
      )}
    />
  );
}
