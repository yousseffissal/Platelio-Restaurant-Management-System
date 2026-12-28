import { useCallback, useState } from "react";
import { AlertCircle, CheckCircle2, Truck } from "lucide-react";
import { clientError } from "../client/api/clientApi";
import { staffOrders } from "./orderApi";
import useOrderPoll from "./useOrderPoll";
import { actions, operations, deliveryOperations } from "./orderStatusUtils.js";

import { inputStyle, primaryButton as red, secondaryButton as subdued } from "../dashboards/admin/styles";

export default function StaffOrderActions({ order, role, onChanged, disabled }) {
  const [target, setTarget] = useState(null);
  const [reason, setReason] = useState("");
  const [driver, setDriver] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const driverLoad = useCallback((signal) => staffOrders.drivers(signal), []);
  const assignment = role === "RESPONSABLE" && order.livraison &&
    ["CONFIRMEE", "EN_PREPARATION", "PRETE"].includes(order.statut) &&
    ["EN_ATTENTE", "ASSIGNEE"].includes(order.livraison.statut);
  const drivers = useOrderPoll(driverLoad, Boolean(assignment));
  const choices = role === "LIVREUR" ? deliveryOperations(order) : operations(order, role);
  async function execute(action) {
    if (busy || disabled) return;
    if (action === "ASSIGNER" && !driver) return;
    if (["ANNULEE", "ECHOUEE"].includes(action) && !reason.trim()) return;
    setBusy(true); setFeedback(null);
    try {
      if (action === "ASSIGNER") await staffOrders.assign(order.livraison.id, Number(driver));
      else if (role === "LIVREUR") await staffOrders.deliveryStatus(order.livraison.id, action, action === "ECHOUEE" ? reason.trim() : null);
      else await staffOrders.status(order.id, action, action === "ANNULEE" ? reason.trim() : actions[action]);
      setTarget(null); setReason("");
      setFeedback({ ok: true, message: action==="SERVIE" ? "Commande remise au client. L’encaissement reste à effectuer en caisse." : "Opération enregistrée." });
    } catch (err) {
      setFeedback({ ok: false, message: clientError(err) });
    } finally {
      setBusy(false);
      onChanged();
    }
  }
  return <div className="grid gap-3">
    {choices.length > 0 && <div className="flex flex-wrap gap-2">
      {choices.map((a) => <button
        key={a}
        type="button"
        className={["ANNULEE", "ECHOUEE"].includes(a) ? subdued : red}
        disabled={busy || disabled}
        onClick={() => {
        setTarget(a);
        setReason("");
        setFeedback(null);
      }}
      >
        {actions[a]}
      </button>)}
    </div>}
    {assignment && <div className="grid gap-2 rounded-2xl border border-platelio-border p-3">
      <h3 className="flex items-center gap-2 font-bold"><Truck size={18} /> Affectation du livreur</h3>
      {order.livraison.employeId && <p className="text-xs text-platelio-muted">Livreur actuel : #{order.livraison.employeId}</p>}
      <div className="flex flex-wrap gap-2">
        <select
          aria-label="Livreur"
          className={`${inputStyle} !w-auto flex-1`}
          value={driver}
          onChange={(e) => setDriver(e.target.value)}
          disabled={busy || drivers.loading}
        >
          <option value="">Choisir un livreur</option>
          {(drivers.data || []).map((d) => <option key={d.id} value={d.id}>{d.prenom} {d.nom}</option>)}
        </select>
        <button
          type="button"
          className={red}
          disabled={busy || disabled || !driver}
          onClick={() => setTarget("ASSIGNER")}
        >Assigner</button>
      </div>
      {drivers.error && <p className="text-sm text-red-700">{drivers.error}</p>}
    </div>}
    {target && <div className="grid gap-3 rounded-2xl border border-platelio-border-strong bg-platelio-subtle p-4">
      <p className="font-bold">Confirmer : {target === "ASSIGNER" ? "assigner le livreur" : actions[target]} ?</p>
      {["ANNULEE", "ECHOUEE"].includes(target) && <label className="grid gap-1 text-sm font-semibold">Motif<textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        maxLength={255}
        rows={2}
        className={inputStyle}
        required
      /></label>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={subdued} disabled={busy} onClick={() => setTarget(null)}>Retour</button>
        <button
          type="button"
          className={red}
          disabled={busy || disabled || (["ANNULEE", "ECHOUEE"].includes(target) && !reason.trim()) || (target === "ASSIGNER" && !driver)}
          onClick={() => execute(target)}
        >
          {busy ? "Enregistrement…" : "Confirmer l’action"}
        </button>
      </div>
    </div>}
    {feedback && <p
      role={feedback.ok ? "status" : "alert"}
      className={`flex items-center gap-2 rounded-xl p-3 text-sm font-semibold ${feedback.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}
    >{feedback.ok ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />} {feedback.message}</p>}
  </div>;
}
