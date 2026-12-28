import { useState } from "react";
import { Check, Clock3, FileText, MapPin, Phone, Truck, Utensils, CalendarClock } from "lucide-react";
import OrderStatus from "./OrderStatus.jsx";
import { labels, modes, dateOrder } from "./orderStatusUtils.js";
import { formatPrice } from "../client/cart";
import FactureDetailModal from "../facturation/FactureDetailModal";
import { factureApi } from "../facturation/factureApi";
import { clientError } from "../client/api/clientApi";
import { secondaryButton } from "../dashboards/admin/styles";

export default function OrderDetail({
  order,
  children,
  appearance = "client",
  canViewFacture = false,
  userRole = null,
  onFactureChanged = null,
}) {
  const [factureOpen, setFactureOpen] = useState(false);
  const [printing,setPrinting]=useState(false);
  const [printError,setPrintError]=useState("");
  async function printAddition(){
    setPrinting(true);setPrintError("");
    try{await factureApi.downloadAddition(order.id,order.numeroUnique);}
    catch(e){setPrintError(clientError(e));}finally{setPrinting(false);}
  }
  // La page client conserve son propre thème.
  const staff = appearance === "staff";
  const muted = staff ? "text-platelio-muted" : "text-client-muted";
  const primary = staff ? "text-platelio-primary" : "text-client-primary";
  const border = staff ? "border-platelio-border" : "border-client-line";
  const rule = staff ? "bg-platelio-border" : "bg-client-line";
  const active = staff ? "bg-platelio-primary text-white" : "bg-client-primary text-white";
  const soft = staff ? "bg-platelio-accent-soft text-platelio-primary" : "bg-client-soft text-client-primary";
  const surface = staff ? "bg-platelio-subtle/60" : "";
  const { livraison, historique = [], articles = [] } = order;
  return <div className="grid min-w-0 gap-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <p className={`text-xs font-semibold ${muted}`}>Commande</p>
        <h2 className="break-all text-lg font-extrabold sm:text-2xl">{order.numeroUnique}</h2>
        <p className={`mt-1 flex items-center gap-1 text-xs ${muted}`}><CalendarClock size={14} />{dateOrder(order.dateCreation)} · {modes[order.modeConsommation]}{order.tableId ? ` · Table #${order.tableId}` : ""}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {staff && canViewFacture && (
          <button
            type="button"
            className={secondaryButton}
            onClick={() => setFactureOpen(true)}
          >
            <FileText size={16} /> {order.statut==="TERMINEE"?"Facture":"Addition"}
          </button>
        )}
        {staff && userRole==="SERVEUR" && order.statut==="SERVIE" && <button type="button" className={secondaryButton} disabled={printing} onClick={printAddition}><FileText size={16} /> Imprimer l’addition</button>}
        <OrderStatus status={order.statut} appearance={appearance} />
      </div>
    </div>
    {printError&&<p role="alert" className="text-sm text-red-700">{printError}</p>}
    {children}
    <div className={`rounded-2xl border ${border} p-4 ${surface}`}>
      <h3 className="mb-3 flex items-center gap-2 font-extrabold"><Utensils size={18} className={primary} /> Articles commandés</h3>
      {articles.map((a, index) => <div
        key={`${a.produitId}-${index}`}
        className={`flex flex-wrap items-center justify-between gap-2 border-t ${border} py-3 text-sm`}
      >
        <div className="min-w-0 flex-1">
          <p className="break-words font-bold">{a.quantite} × {a.nom}</p>
          {a.instructionsParticulieres && <p className={`break-words text-xs ${muted}`}>
            {a.instructionsParticulieres}
          </p>}
        </div>
        <span className="font-bold">{formatPrice(Number(a.prixUnitaire) * a.quantite)}</span>
      </div>)}
      {(order.modeConsommation !== "SUR_PLACE" || Number(order.fraisLivraison) > 0) && (
        <div className={`flex justify-between border-t ${border} pt-3 text-sm`}>
          <span>Livraison</span>
          <span>
            {formatPrice(order.fraisLivraison)}
          </span>
        </div>
      )}
      {Number(order.fraisReservation)>0&&<div className="mt-2 flex justify-between text-sm">
        <span>Frais de réservation</span>
        <span>
          {formatPrice(order.fraisReservation)}
        </span>
      </div>}
      <div
        className={`mt-2 flex justify-between border-t ${border} pt-2 text-base font-extrabold ${primary}`}
      >
        <span>Total</span>
        <span>
          {formatPrice(order.montantTotal)}
        </span>
      </div>
    </div>
    {livraison && <div className={`grid gap-2 rounded-2xl border ${border} p-4 text-sm ${surface}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-extrabold"><Truck size={19} /> Livraison</h3>
        <OrderStatus status={livraison.statut} appearance={appearance} />
      </div>
      {livraison.adresseLivraison && <p className="flex items-start gap-2 break-words">
        <MapPin size={16} className={`mt-0.5 shrink-0 ${primary}`} />
        <span className="min-w-0 break-words">
          {livraison.adresseLivraison}
        </span>
      </p>}
      {livraison.telephoneContact && <p className="flex items-center gap-2">
        <Phone size={16} />
        {livraison.telephoneContact}
      </p>}
      {livraison.instructionsClient && <p className={`break-words ${muted}`}>
        {livraison.instructionsClient}
      </p>}
      {livraison.heureRecuperation && <p>Récupérée : {dateOrder(livraison.heureRecuperation)}</p>}
      {livraison.heureDepart && <p>Départ : {dateOrder(livraison.heureDepart)}</p>}
      {livraison.heureRemise && <p>Remise : {dateOrder(livraison.heureRemise)}</p>}
      {livraison.motifEchec && <p className="text-red-700">{livraison.motifEchec}</p>}
    </div>}
    <div className={`rounded-2xl border ${border} p-4 ${surface}`}>
      <h3 className="mb-4 flex items-center gap-2 font-extrabold"><Clock3 size={19} className={primary} /> Suivi de la commande</h3>
      <ol className="grid gap-0">
        {historique.map((h, index) => <li key={`${h.dateHeure}-${index}`} className="relative flex min-w-0 gap-3 pb-4 last:pb-0">
          {index < historique.length - 1 && <span className={`absolute bottom-0 left-[13px] top-7 w-0.5 ${rule}`} aria-hidden="true" />}
          <span
            className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${index === historique.length - 1 ? active : soft}`}
          >
            <Check size={15} />
          </span>
          <div className="min-w-0">
            <p className="font-bold">{labels[h.statut] || h.statut}</p>
            <p className={`text-xs ${muted}`}>
              {dateOrder(h.dateHeure)}
            </p>
            {h.description && <p className={`mt-1 break-words text-xs ${muted}`}>
            {h.description}
          </p>}
          </div>
        </li>)}
      </ol>
    </div>
    {factureOpen && (
      <FactureDetailModal
        commandeId={order.id}
        role={userRole}
        onClose={() => setFactureOpen(false)}
        onChanged={(updated) => onFactureChanged?.(updated)}
      />
    )}
  </div>;
}
