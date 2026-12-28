import { useCallback, useState } from "react";
import { FileText, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Modal, Empty, ErrorNotice, Loading } from "./AdminUI";
import { primaryButton, secondaryButton } from "../styles";
import { formatPrice } from "../../../client/cart";
import { labels } from "../../../orders/orderStatusUtils";
import { staffOrders } from "../../../orders/orderApi";
import useOrderPoll from "../../../orders/useOrderPoll";
import OrderDetail from "../../../orders/OrderDetail";
import StaffOrderActions from "../../../orders/StaffOrderActions";
import { factureApi } from "../../../facturation/factureApi";
import { errorMessage } from "../utils";

export default function TableVisitModal({table, visitId, role, stale, onClose, onChanged, onDepart, newOrderPath}) {
  const v = table?.visite?.id === visitId ? table.visite : null;
  const [selected,setSelected] = useState(null);
  const [printing,setPrinting] = useState(false);
  const [error,setError] = useState("");
  const load = useCallback(signal=>staffOrders.detail(selected,signal),[selected]);
  const detail = useOrderPoll(load,Boolean(selected && v));
  async function print(o) {
    setPrinting(true);setError("");
    try {await factureApi.downloadAddition(o.id,o.numeroUnique);}
    catch(e){setError(errorMessage(e));}finally{setPrinting(false);}
  }
  return <Modal
    title={`Table ${table?.numero ?? ""} · Visite`}
    wide="xl"
    onClose={onClose}
    scrollKey={selected}
  >
    <div className="space-y-4 p-4 sm:p-6">
      {!v ? <Empty contained title="Visite terminée" description="Cette visite n’est plus active." /> : <>
        {stale && <ErrorNotice
          message="Actualisation indisponible. Les actions sont suspendues."
          retry={onChanged}
        />}
        <ErrorNotice message={error} />
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-platelio-subtle p-3 text-sm">
          {[[ "Total",v.total],["Encaissé",v.paye],["Reste à payer",v.reste]].map(([label,value])=><div key={label} className="min-w-0">
            <p className="text-xs text-platelio-muted">
              {label}
            </p>
            <strong className="break-words">
              {formatPrice(value)}
            </strong>
          </div>)}
        </div>
        <p
          className={v.liberable?"text-sm font-semibold text-emerald-700":"text-sm font-semibold text-amber-800"}
        >
          {v.motif}
        </p>
        {selected ? <>
          <button className={secondaryButton} onClick={()=>setSelected(null)}><ArrowLeft size={15} /> Retour aux commandes</button>
          {detail.loading ? <Loading/> : detail.data ? <>
            <ErrorNotice message={detail.error} retry={detail.refresh} />
            <OrderDetail
              order={detail.data}
              appearance="staff"
              userRole={role}
              canViewFacture
              onFactureChanged={()=>{
            detail.refresh();
            onChanged();
          }}
            >
              <StaffOrderActions
                order={detail.data}
                role={role}
                disabled={stale||!!detail.error}
                onChanged={()=>{
            detail.refresh();
            onChanged();
          }}
              />
            </OrderDetail>
          </> : <ErrorNotice message={detail.error||"Commande introuvable."} retry={detail.refresh} />}
        </> : <>
          {!v.commandes.length ? <Empty contained title="Aucune commande pour cette visite" /> : <div className="divide-y divide-platelio-border">
            {v.commandes.map(o=><div key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="break-all font-bold">{o.numeroUnique}</p>
                <p className="text-xs text-platelio-muted">{labels[o.statut]||o.statut} · {formatPrice(o.total)}</p>
                <p className={o.encaissee?"text-xs text-emerald-700":"text-xs text-platelio-muted"}>
                  {o.encaissee?"Encaissement confirmé":o.annulee?"Annulée":`Reste : ${formatPrice(o.reste)}`}
                </p>
              </div>
              <button className={secondaryButton} onClick={()=>setSelected(o.id)}>Détails</button>
              {o.statut==="SERVIE" && !o.encaissee && <button className={secondaryButton} disabled={printing||stale} onClick={()=>print(o)}><FileText size={16} /> Addition PDF</button>}
            </div>)}
          </div>}
          <div className="flex flex-wrap gap-2">
            {newOrderPath&&table.commandePossible&&!stale&&<Link
              className={primaryButton}
              to={`${newOrderPath}?tableId=${table.id}${v.reservationId?`&reservationId=${v.reservationId}`:""}`}
            >Prendre la commande</Link>}
            {onDepart&&<button
              className={primaryButton}
              disabled={!v.liberable||stale}
              onClick={()=>onDepart(table)}
            >Confirmer le départ</button>}
          </div>
        </>}
      </>}
    </div>
  </Modal>;
}
