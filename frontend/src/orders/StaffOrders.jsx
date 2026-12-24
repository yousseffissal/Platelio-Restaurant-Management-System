import { useCallback, useState } from "react";
import { ClipboardList, RefreshCw, ChevronLeft, ChevronRight, Truck, Search } from "lucide-react";
import { staffOrders } from "./orderApi";
import useOrderPoll from "./useOrderPoll";
import OrderStatus from "./OrderStatus.jsx";
import OrderDetail from "./OrderDetail";
import StaffOrderActions from "./StaffOrderActions";
import { labels, modes, orderStatuses, deliveryStatuses, dateOrder } from "./orderStatusUtils.js";
import { formatPrice } from "../client/cart";

const panel = "min-w-0 rounded-2xl border border-platelio-panel bg-white p-4 shadow-sm";
const button = "inline-flex min-h-10 items-center gap-2 rounded-xl border border-platelio-border-strong bg-white px-3 py-2 text-sm font-bold hover:bg-platelio-subtle disabled:opacity-40";
const select = "min-w-0 rounded-xl border border-platelio-input bg-white px-3 py-2.5 text-sm";
const copy = {
  RESPONSABLE: ["Suivi des commandes", "Toutes les commandes, leur progression et l’affectation des livraisons."],
  CAISSIER: ["Commandes & encaissement", "Confirmez les commandes à emporter et les livraisons, puis clôturez les commandes remises."],
  SERVEUR: ["Commandes en salle", "Suivez les commandes sur place et confirmez leur remise à table."],
  CUISINIER: ["File de préparation", "Les commandes confirmées par la salle ou la caisse arrivent ici."],
  LIVREUR: ["Mes livraisons", "Retrouvez les livraisons qui vous sont assignées et signalez leur progression."],
};

export default function StaffOrders({ role }) {
  const driver = role === "LIVREUR";
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState(role === "CAISSIER" ? "EN_ATTENTE" : "");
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
  return <section className="my-6 grid min-w-0 gap-4 text-platelio-dark">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{copy[role][0]}</h2><p className="mt-1 text-sm text-platelio-muted">{copy[role][1]}</p></div>
      <button type="button" className={button} onClick={refresh}><RefreshCw size={17}/> Actualiser</button>
    </div>
    <div className={`${panel} flex flex-wrap items-center gap-3`}>
      <span className="inline-flex items-center gap-2 text-sm font-bold"><Search size={17}/> Filtres</span>
      <label className="grid min-w-[145px] flex-1 gap-1 text-xs font-semibold">Statut
        <select value={status} onChange={(e) => { setStatus(e.target.value); reset(); }} className={select}>
          <option value="">Tous les statuts</option>
          {(driver ? deliveryStatuses : orderStatuses.filter(s => role !== "CUISINIER" || s !== "EN_ATTENTE")).map(s => <option key={s} value={s}>{labels[s]}</option>)}
        </select>
      </label>
      {!driver && role !== "SERVEUR" && <label className="grid min-w-[145px] flex-1 gap-1 text-xs font-semibold">Mode
        <select value={mode} onChange={(e) => { setMode(e.target.value); reset(); }} className={select}><option value="">Tous les modes</option>{Object.entries(modes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
      </label>}
      {list.data && <span className="rounded-full bg-platelio-accent-soft px-3 py-2 text-xs font-bold text-platelio-primary">{list.data.total} résultat(s)</span>}
    </div>
    {(list.error || detail.error) && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{list.error || detail.error}</div>}
    <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <div className="grid min-w-0 gap-2">
        {list.loading ? <div className={panel}>Chargement…</div> : !rows.length ? <div className={`${panel} grid justify-items-center gap-2 py-8 text-center text-platelio-muted`}><ClipboardList size={30}/><p>{list.data ? "Aucune commande pour ce filtre." : "Impossible de charger les commandes."}</p></div> :
          rows.map((row) => {
            const id = driver ? row.commandeId : row.id;
            return <button type="button" aria-pressed={selected === id} key={row.id} onClick={() => setSelected(id)}
              className={`${panel} grid min-w-0 gap-2 text-left transition ${selected === id ? "ring-2 ring-platelio-accent" : "hover:border-platelio-accent"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-platelio-muted">{driver ? "Livraison #" + row.id : dateOrder(row.dateCreation)}</span><OrderStatus status={row.statut}/></div>
              <p className="break-all text-sm font-bold">{driver ? "Commande #" + id : row.numeroUnique}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="min-w-0 break-words">{driver ? row.adresseLivraison : modes[row.modeConsommation] + (row.tableId ? " · Table #" + row.tableId : "")}</span>{!driver && <strong className="text-platelio-primary">{formatPrice(row.montantTotal)}</strong>}</div>
            </button>;
          })}
        {list.data && list.data.total > 20 && <div className="flex justify-between gap-2"><button type="button" className={button} disabled={page <= 1} onClick={() => { setPage(p => p - 1); setSelected(null); }}><ChevronLeft size={16}/> Préc.</button><span className="self-center text-sm">{page}</span><button type="button" className={button} disabled={page * 20 >= list.data.total} onClick={() => { setPage(p => p + 1); setSelected(null); }}>Suiv. <ChevronRight size={16}/></button></div>}
      </div>
      <article className={panel}>
        {!selected ? <div className="grid justify-items-center gap-3 py-10 text-center text-platelio-muted">{driver ? <Truck size={34}/> : <ClipboardList size={34}/>}<p>Sélectionnez une commande pour consulter ses détails.</p></div> :
          detail.loading ? <p>Chargement du suivi…</p> : detail.data ? <OrderDetail order={detail.data}>
            <StaffOrderActions key={selected} order={detail.data} role={role} onChanged={refresh} disabled={Boolean(detail.error) || detail.refreshing}/>
          </OrderDetail> : <p className="text-red-700">{detail.error || "Commande introuvable"}</p>}
      </article>
    </div>
  </section>;
}
