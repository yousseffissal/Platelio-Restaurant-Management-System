import { useCallback, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ClipboardList, RefreshCw, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { clientOrders } from "../../orders/orderApi";
import useOrderPoll from "../../orders/useOrderPoll";
import OrderDetail from "../../orders/OrderDetail";
import OrderStatus from "../../orders/OrderStatus.jsx";
import { modes, dateOrder } from "../../orders/orderStatusUtils.js";
import { formatPrice } from "../cart";
import { CLIENT_ROUTES as R } from "../../routers/router";
import { EmptyState, ErrorState, LoadingState } from "../components/ClientUI";
import { page, heading, panel, primary, secondary } from "../clientStyles";

export default function ClientOrders() {
  const [params, setParams] = useSearchParams();
  const [numPage, setPage] = useState(1);
  const id = Number(params.get("id"));
  const selected = Number.isSafeInteger(id) && id > 0;
  const load = useCallback((signal) => clientOrders.list({ page: numPage, taille: 10 }, signal), [numPage]);
  const getDetail = useCallback((signal) => clientOrders.detail(id, signal), [id]);
  const list = useOrderPoll(load);
  const detail = useOrderPoll(getDetail, selected);
  const rows = list.data?.elements || [];
  return <section className={page}>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className={heading}>Mes <span className="text-client-primary">commandes.</span></h1><p className="mt-2 text-client-muted">Retrouvez vos commandes et leur progression.</p></div>
      <button type="button" className={secondary} onClick={() => { list.refresh(); detail.refresh(); }}><RefreshCw size={17}/> Actualiser</button>
    </div>
    {(list.error || detail.error) && <div className="mb-4 rounded-2xl bg-client-error-soft p-3 text-sm text-client-error" role="alert">{list.error || detail.error}</div>}
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)]">
      <div className="grid gap-3">
        {list.loading ? <LoadingState text="Chargement de vos commandes…"/> : !list.data ? <ErrorState message="Impossible de charger les commandes." onRetry={list.refresh}/> : rows.length === 0 ? <EmptyState title="Aucune commande" description="Vos prochaines commandes apparaîtront ici."><Link className={primary} to={R.MENU}>Explorer le menu <ArrowRight size={18}/></Link></EmptyState> :
          rows.map((o) => <button key={o.id} type="button" onClick={() => setParams({ id: o.id })} aria-pressed={selected && id === o.id} className={`${panel} grid gap-2 p-4 text-left transition ${id === o.id ? "ring-2 ring-client-orange" : "hover:border-client-orange"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold text-client-muted">{dateOrder(o.dateCreation)}</p><OrderStatus status={o.statut}/></div>
            <p className="break-all text-sm font-bold">{o.numeroUnique}</p>
            <div className="flex justify-between text-sm"><span>{modes[o.modeConsommation]}</span><strong className="text-client-primary">{formatPrice(o.montantTotal)}</strong></div>
          </button>)}
        {list.data && list.data.total > 10 && <div className="flex items-center justify-between gap-2"><button className={secondary} disabled={numPage <= 1} onClick={() => setPage(n => n - 1)}><ChevronLeft size={16}/> Préc.</button><span>{numPage}</span><button className={secondary} disabled={numPage * 10 >= list.data.total} onClick={() => setPage(n => n + 1)}>Suiv. <ChevronRight size={16}/></button></div>}
      </div>
      {selected ? <article className={`${panel} order-first p-4 sm:p-6 lg:order-none`}>{detail.loading ? <LoadingState text="Chargement du suivi…"/> : detail.data ? <OrderDetail order={detail.data}/> : <ErrorState message={detail.error || "Commande introuvable."} onRetry={detail.refresh}/>}</article> : <div className={`${panel} grid place-items-center gap-2 p-8 text-center text-client-muted`}><ClipboardList size={32}/><p>Sélectionnez une commande pour consulter son suivi.</p></div>}
    </div>
  </section>;
}
