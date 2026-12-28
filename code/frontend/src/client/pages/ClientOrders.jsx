// Affiche l’historique et le suivi des commandes du client.
import { useCallback, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ClipboardList, RefreshCw, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { clientOrders } from "../../orders/orderApi";
import useOrderPoll from "../../orders/useOrderPoll";
import OrderDetail from "../../orders/OrderDetail";
import OrderLayout from "../../orders/OrderLayout";
import OrderStatus from "../../orders/OrderStatus.jsx";
import { modes, dateOrder } from "../../orders/orderStatusUtils.js";
import { formatPrice } from "../cart";
import { CLIENT_ROUTES as R } from "../../routers/router";
import { EmptyState, ErrorState, LoadingState } from "../components/ClientUI";
import { container, heading, panel, primary, secondary } from "../clientStyles";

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

  function selectOrder(nextId) {
    const next = new URLSearchParams(params);
    next.set("id", String(nextId));
    setParams(next);
  }

  function backToList() {
    const next = new URLSearchParams(params);
    next.delete("id");
    setParams(next, { replace: true });
  }

  return (
    <div className={`${container} py-5 sm:py-7 lg:py-8`}>
      <OrderLayout
        appearance="client"
        selectedId={selected ? id : null}
        onBack={backToList}
        listKey={numPage}
        heading={
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className={heading}>Mes <span className="text-client-primary">commandes.</span></h1>
              <p className="mt-2 text-client-muted">Retrouvez vos commandes et leur progression.</p>
            </div>
            <button
              type="button"
              className={secondary}
              onClick={() => {
              list.refresh();
              detail.refresh();
            }}
            >
              <RefreshCw size={17} className={list.refreshing ? "animate-spin" : ""} /> Actualiser
            </button>
          </div>
        }
        listTitle="Mes commandes"
        listEmpty={list.loading || !list.data || !rows.length}
        detailEmpty={!selected || detail.loading || !detail.data}
        listNotice={list.error && list.data ? (
          <div className="rounded-2xl bg-client-error-soft p-3 text-sm text-client-error" role="alert">
            {list.error}
          </div>
        ) : null}
        list={list.loading ? (
          <LoadingState contained text="Chargement de vos commandes…" />
        ) : !list.data ? (
          <ErrorState
            contained
            message={list.error || "Impossible de charger les commandes."}
            onRetry={list.refresh}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            contained
            icon={ClipboardList}
            title="Aucune commande"
            description="Vos prochaines commandes apparaîtront ici."
          >
            <Link className={primary} to={R.MENU}>Explorer le menu <ArrowRight size={18} /></Link>
          </EmptyState>
        ) : (
          <div className="grid gap-3 p-3 sm:p-4">
            {rows.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => selectOrder(o.id)}
                aria-pressed={selected && id === o.id}
                className={`${panel} grid gap-2 p-4 text-left transition ${selected && id === o.id ? "ring-2 ring-client-orange" : "hover:border-client-orange"}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-client-muted">{dateOrder(o.dateCreation)}</p>
                  <OrderStatus status={o.statut} />
                </div>
                <p className="break-all text-sm font-bold">{o.numeroUnique}</p>
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <span>{modes[o.modeConsommation]}</span>
                  <strong className="text-client-primary">
                    {formatPrice(o.montantTotal)}
                  </strong>
                </div>
              </button>
            ))}
          </div>
        )}
        pagination={list.data && list.data.total > 10 ? (
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t border-client-line p-3 sm:px-4"
          >
            <button
              type="button"
              className={secondary}
              disabled={numPage <= 1}
              onClick={() => setPage(n => n - 1)}
            >
              <ChevronLeft size={16} /> Préc.
            </button>
            <span className="text-sm font-semibold tabular-nums">{numPage}</span>
            <button
              type="button"
              className={secondary}
              disabled={numPage * 10 >= list.data.total}
              onClick={() => setPage(n => n + 1)}
            >
              Suiv. <ChevronRight size={16} />
            </button>
          </div>
        ) : null}
        detailTitle="Détail et suivi"
        detail={!selected ? (
          <EmptyState
            contained
            icon={ClipboardList}
            title="Aucune commande sélectionnée"
            description="Sélectionnez une commande pour consulter son suivi."
          />
        ) : detail.loading ? (
          <LoadingState contained text="Chargement du suivi…" />
        ) : !detail.data ? (
          <ErrorState
            contained
            message={detail.error || "Commande introuvable."}
            onRetry={detail.refresh}
          />
        ) : (
          <div className="space-y-4 p-4 sm:p-6">
            {detail.error && <div className="rounded-2xl bg-client-error-soft p-3 text-sm text-client-error" role="alert">
              {detail.error}
            </div>}
            <OrderDetail order={detail.data} />
          </div>
        )}
      />
    </div>
  );
}
