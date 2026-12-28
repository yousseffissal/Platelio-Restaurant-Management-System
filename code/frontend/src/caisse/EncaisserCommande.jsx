import { useEffect, useState } from "react";
import { Wallet } from "lucide-react";
import { caisseApi, montantExact, montantNormalise } from "./caisseApi";
import {
  factureApi,
  MODE_PAIEMENTS,
  MODE_PAIEMENT_LABELS,
} from "../facturation/factureApi";
import { formatPrice } from "../client/cart";
import { errorMessage } from "../dashboards/admin/utils";
import { ErrorNotice, Field } from "../dashboards/admin/components/AdminUI";
import { inputStyle, primaryButton } from "../dashboards/admin/styles";

export default function EncaisserCommande({ order, disabled, onBusy, onSaved }) {
  const [received, setReceived] = useState("");
  const [promo,setPromo]=useState("");
  const [modePaiement, setModePaiement] = useState("ESPECES");
  const [reference, setReference] = useState("");
  const [factureDetail, setFactureDetail] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    factureApi
      .byCommande(order.id, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setFactureDetail(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFactureDetail(null);
      });
    return () => controller.abort();
  }, [order.id, order.statut, order.montantTotal]);

  const montantDu =
    factureDetail != null ? factureDetail.resteAPayer : order.montantTotal;
  const dejaSoldee = factureDetail != null && Number(montantDu) === 0;
  const exact = dejaSoldee || montantExact(received, montantDu);
  const factureBloquee =
    factureDetail?.facture?.statut === "ANNULEE" ||
    factureDetail?.facture?.statut === "REMBOURSEE";

  async function promotion(retirer){
    if(busy)return;setBusy(true);onBusy(true);setError("");
    try{
      const id=factureDetail.facture.id;
      setFactureDetail(await (retirer?factureApi.retirerPromotion(id):factureApi.appliquerPromotion(id,promo.trim())));
      setReceived("");
      setPromo("");
    }
    catch(err){setError(errorMessage(err));}finally{
      setBusy(false);
      onBusy(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (!exact || busy || disabled || factureBloquee) return;
    setBusy(true);
    onBusy(true);
    setError("");
    try {
      const recu = await caisseApi.encaisserCommande(
        order.id,
        dejaSoldee ? "0.00" : montantNormalise(received),
        modePaiement,
        reference.trim() || null,
      );
      onSaved(recu);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
      onBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="grid gap-3 rounded-2xl border border-platelio-peach bg-platelio-accent-soft/40 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-bold">
          <Wallet size={20} /> Encaissement
        </h3>
        <strong className="text-lg text-platelio-primary">
          {formatPrice(montantDu)}
        </strong>
      </div>
      {factureDetail?.facture && (
        <div
          className="rounded-xl border border-platelio-border bg-white/80 px-3 py-2 text-xs text-platelio-muted"
        >
          Facture <strong>{factureDetail.facture.numeroFacture}</strong> · Net{" "}
          {formatPrice(factureDetail.facture.montantNetAPayer)} · Déjà payé{" "}
          {formatPrice(factureDetail.facture.montantPaye)}
          {Number(factureDetail.facture.montantRemises) > 0 && (
            <span className="font-semibold text-emerald-700">
              {" "}
              (remise -{formatPrice(factureDetail.facture.montantRemises)})
            </span>
          )}
        </div>
      )}
      {factureDetail?.facture?.statut==="EMISE"&&<div className="flex flex-wrap gap-2">
        <input
          className={inputStyle+" flex-1 min-w-0"}
          placeholder="Code promo"
          value={promo}
          onChange={e=>setPromo(e.target.value)}
          disabled={busy}
        />
        <button
          type="button"
          className={primaryButton}
          disabled={busy||!promo.trim()}
          onClick={()=>promotion(false)}
        >Appliquer</button>
        {factureDetail.facture.promotionId!=null&&<button type="button" className={primaryButton} disabled={busy} onClick={()=>promotion(true)}>Retirer</button>}
      </div>}
      {factureBloquee ? (
        <ErrorNotice
          message={`Encaissement impossible : la facture est ${factureDetail.facture.statut}.`}
        />
      ) : dejaSoldee ? (
        <p
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          La facture est déjà intégralement payée. Vous pouvez clôturer la
          commande sans nouvel encaissement.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Mode de paiement">
            <select
              className={inputStyle}
              value={modePaiement}
              disabled={busy}
              onChange={(e) => setModePaiement(e.target.value)}
            >
              {MODE_PAIEMENTS.map((m) => (
                <option key={m} value={m}>
                  {MODE_PAIEMENT_LABELS[m]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Montant reçu (MAD)">
            <input
              inputMode="decimal"
              className={inputStyle}
              value={received}
              disabled={busy}
              onChange={(e) => setReceived(e.target.value)}
              placeholder="0,00"
              required
            />
          </Field>
          {modePaiement !== "ESPECES" && (
            <div className="sm:col-span-2">
              <Field label="Référence de transaction (optionnelle)">
                <input
                  type="text"
                  maxLength={80}
                  className={inputStyle}
                  value={reference}
                  disabled={busy}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="N° TPE, virement, mobile…"
                />
              </Field>
            </div>
          )}
        </div>
      )}
      {!dejaSoldee && received && !exact && (
        <p className="text-sm text-red-700">
          Le montant reçu doit correspondre au reste dû ({formatPrice(montantDu)}).
        </p>
      )}
      <ErrorNotice message={error} />
      <button
        type="submit"
        className={primaryButton}
        disabled={busy || disabled || !exact || factureBloquee}
      >
        {busy
          ? "Encaissement…"
          : dejaSoldee
            ? "Clôturer la commande"
            : "Encaisser et clôturer"}
      </button>
    </form>
  );
}
