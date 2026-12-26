import { useState } from "react";
import { Wallet } from "lucide-react";
import { caisseApi, montantExact, montantNormalise } from "./caisseApi";
import { formatPrice } from "../client/cart";
import { errorMessage } from "../dashboards/admin/utils";
import { ErrorNotice, Field } from "../dashboards/admin/components/AdminUI";
import { inputStyle, primaryButton } from "../dashboards/admin/styles";

export default function EncaisserCommande({ order, disabled, onBusy, onSaved }) {
  const [received, setReceived] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const exact = montantExact(received, order.montantTotal);

  async function submit(e) {
    e.preventDefault();
    if (!exact || busy || disabled) return;
    setBusy(true); onBusy(true); setError("");
    try {
      const recu = await caisseApi.encaisserCommande(order.id, montantNormalise(received));
      onSaved(recu);
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); onBusy(false); }
  }

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-platelio-peach bg-platelio-accent-soft/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-bold"><Wallet size={20}/> Encaissement</h3>
        <strong className="text-lg text-platelio-primary">{formatPrice(order.montantTotal)}</strong>
      </div>
      <Field label="Montant reçu (MAD)">
        <input inputMode="decimal" className={inputStyle} value={received} disabled={busy}
          onChange={e => setReceived(e.target.value)} placeholder="0,00" required />
      </Field>
      {received && !exact && <p className="text-sm text-red-700">Le montant reçu doit correspondre au total dû.</p>}
      <ErrorNotice message={error} />
      <button type="submit" className={primaryButton} disabled={busy || disabled || !exact}>
        {busy ? "Encaissement…" : "Encaisser et clôturer"}
      </button>
    </form>
  );
}
