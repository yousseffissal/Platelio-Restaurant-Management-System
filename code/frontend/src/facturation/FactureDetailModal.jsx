import { useCallback, useState } from "react";
import {
  CreditCard,
  Download,
  ReceiptText,
  RotateCcw,
  Tag,
  Wallet,
} from "lucide-react";
import {
  factureApi,
  MODE_PAIEMENTS,
  MODE_PAIEMENT_LABELS,
  STATUT_FACTURE_BADGES,
  STATUT_FACTURE_LABELS,
  STATUT_PAIEMENT_BADGES,
  STATUT_PAIEMENT_LABELS,
} from "./factureApi";
import { formatPrice } from "../client/cart";
import { modes as modeLabels, labels as orderStatusLabels } from "../orders/orderStatusUtils";
import useRequest from "../dashboards/admin/hooks/useRequest";
import { errorMessage, formatDate } from "../dashboards/admin/utils";
import {
  ErrorNotice,
  Field,
  Loading,
  Modal,
  SuccessNotice,
} from "../dashboards/admin/components/AdminUI";
import {
  inputStyle,
  panelStyle,
  primaryButton,
  secondaryButton,
} from "../dashboards/admin/styles";
import { ROLES } from "../tools/roles";

export function FactureStatusBadge({ statut }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold ${
        STATUT_FACTURE_BADGES[statut] || "bg-stone-100 text-stone-600 border-stone-200"
      }`}
    >
      {STATUT_FACTURE_LABELS[statut] || statut || "—"}
    </span>
  );
}

function PaiementRow({ paiement, isAdmin, busy, onRefund }) {
  const [open, setOpen] = useState(false);
  const remboursable = Math.max(
    0,
    Number(paiement.montant) - Number(paiement.montantRembourse || 0),
  );
  const [montant, setMontant] = useState(remboursable.toFixed(2));
  const [motif, setMotif] = useState("");
  const [matricule,setMatricule]=useState(""); const [password,setPassword]=useState(""); const [code,setCode]=useState("");
  const canRefund =
    isAdmin &&
    remboursable > 0 &&
    (paiement.statut === "VALIDE" ||
      paiement.statut === "PARTIELLEMENT_REMBOURSE");

  async function submitRefund(e) {
    e.preventDefault();
    if (!canRefund || busy) return;
    const ok = await onRefund(paiement.id, Number(montant.replace(",", ".")), motif.trim(),{
      matriculeResponsable:matricule,
      motDePasseResponsable:password,
      codeAutorisation:code
    });
    setPassword("");setCode("");
    if (ok) {
      setOpen(false);
      setMotif("");
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-platelio-border bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="text-sm">
              #{paiement.id} · {MODE_PAIEMENT_LABELS[paiement.modePaiement] || paiement.modePaiement}
            </strong>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                STATUT_PAIEMENT_BADGES[paiement.statut] || "bg-stone-100 text-stone-600"
              }`}
            >
              {STATUT_PAIEMENT_LABELS[paiement.statut] || paiement.statut}
            </span>
          </div>
          <p className="mt-1 text-xs text-platelio-muted">
            {formatDate(paiement.datePaiement, true)}
            {paiement.referenceTransaction ? ` · Réf. ${paiement.referenceTransaction}` : ""}
          </p>
        </div>
        <div className="text-right">
          <strong className="text-base text-platelio-primary">
            {formatPrice(paiement.montant)}
          </strong>
          {Number(paiement.montantRembourse) > 0 && (
            <p className="text-xs font-semibold text-red-700">
              Remboursé : -{formatPrice(paiement.montantRembourse)}
            </p>
          )}
        </div>
      </div>
      {paiement.motifRemboursement && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
          Motif du remboursement : {paiement.motifRemboursement}
        </p>
      )}
      {canRefund && !open && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={busy}
            className={secondaryButton}
            onClick={() => {
              setMontant(remboursable.toFixed(2));
              setOpen(true);
            }}
          >
            <RotateCcw size={15} /> Rembourser
          </button>
        </div>
      )}
      {canRefund && open && (
        <form
          onSubmit={submitRefund}
          className="grid gap-3 rounded-xl border border-red-200 bg-red-50/50 p-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={`Montant à rembourser (max ${formatPrice(remboursable)})`}>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={remboursable.toFixed(2)}
                required
                disabled={busy}
                className={inputStyle}
                value={montant}
                onChange={(e) => setMontant(e.target.value)}
              />
            </Field>
            <Field label="Motif du remboursement">
              <input
                type="text"
                required
                maxLength={255}
                disabled={busy}
                className={inputStyle}
                value={motif}
                onChange={(e) => setMotif(e.target.value)}
                placeholder="Ex. erreur de saisie, retour plat…"
              />
            </Field>
          </div>
          <Field label="Matricule du responsable">
            <input
              required
              autoComplete="off"
              className={inputStyle}
              value={matricule}
              onChange={e=>setMatricule(e.target.value)}
            />
          </Field>
          <Field label="Mot de passe personnel du responsable">
            <input
              type="password"
              required
              autoComplete="off"
              className={inputStyle}
              value={password}
              onChange={e=>setPassword(e.target.value)}
            />
          </Field>
          <Field label="Code commun de remboursement">
            <input
              type="password"
              required
              autoComplete="off"
              className={inputStyle}
              value={code}
              onChange={e=>setCode(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={busy}
              className={secondaryButton}
              onClick={() => {
                setOpen(false);
                setPassword("");
                setCode("");
              }}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={busy || !motif.trim() || Number(montant) <= 0 || Number(montant) > remboursable}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-800 disabled:opacity-50"
            >
              <RotateCcw size={15} /> Confirmer le remboursement
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function FactureDetailModal({
  factureId = null,
  commandeId = null,
  role,
  onClose,
  onChanged,
}) {
  const isAdmin = role === ROLES.CAISSIER;
  const canManage = role === ROLES.ADMIN || role === ROLES.CAISSIER;

  const [override, setOverride] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [promoCode, setPromoCode] = useState("");
  const [payMontant, setPayMontant] = useState("");
  const [payMode, setPayMode] = useState("ESPECES");
  const [payRef, setPayRef] = useState("");

  const load = useCallback(
    (signal) =>
      factureId != null
        ? factureApi.getOne(factureId, signal)
        : factureApi.byCommande(commandeId, signal),
    [factureId, commandeId],
  );
  const req = useRequest(load);
  const detail = override || req.data;
  const facture = detail?.facture;
  const auditLoad=useCallback(signal=>canManage&&facture?.id?factureApi.remboursements(facture.id,signal):Promise.resolve([]),[canManage,facture?.id]);
  const audit=useRequest(auditLoad);

  const paiements = detail?.paiements || [];
  const reste = Number(detail?.resteAPayer ?? 0);

  const canApplyPromo = canManage && facture?.statut === "EMISE" && ![
    "TERMINEE",
    "ANNULEE",
    "LIVREE",
    "EN_LIVRAISON"
  ].includes(detail?.statutCommande);
  const canEncaisser =
    role === ROLES.CAISSIER &&
    ["SERVIE","TERMINEE"].includes(detail?.statutCommande) &&
    (detail?.modeConsommation !== "LIVRAISON" || detail?.statutCommande === "TERMINEE") &&
    facture &&
    facture.statut !== "ANNULEE" &&
    facture.statut !== "REMBOURSEE" &&
    facture.statut !== "PAYEE" &&
    reste > 0;

  async function applyPromo(e) {
    e.preventDefault();
    if (!canApplyPromo || busy || !promoCode.trim()) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const updated = await factureApi.appliquerPromotion(facture.id, promoCode.trim());
      setOverride(updated);
      setPromoCode("");
      setPayMontant("");
      setSuccess("Code promotionnel appliqué à la facture.");
      onChanged?.(updated);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function removePromo(){
    if(busy)return;setBusy(true);setError("");
    try{
      const updated=await factureApi.retirerPromotion(facture.id);
      setOverride(updated);
      setPayMontant("");
      onChanged?.(updated);
    }
    catch(err){setError(errorMessage(err));}finally{setBusy(false);}
  }
  async function submitPaiement(e) {
    e.preventDefault();
    if (!canEncaisser || busy) return;
    const raw = (payMontant === "" ? reste.toFixed(2) : payMontant).trim().replace(",", ".");
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0 || value > reste + 1e-9) {
      setError(`Le montant doit être compris entre 0,01 et ${formatPrice(reste)}.`);
      return;
    }
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const updated = await factureApi.encaisser(facture.id, {
        montant: value.toFixed(2),
        modePaiement: payMode,
        referenceTransaction: payRef.trim() || null,
      });
      setOverride(updated);
      setPayMontant("");
      setPayRef("");
      setSuccess(
        updated.facture.statut === "PAYEE"
          ? (updated.statutCommande === "TERMINEE" ? "Facture soldée et synchronisée avec la caisse." : "Facture soldée. La clôture reste à effectuer après remise au client.")
          : "Paiement partiel enregistré.",
      );
      onChanged?.(updated);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleRefund(paiementId, montant, motif,autorisation) {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const updated = await factureApi.rembourser(paiementId, {
        montant: montant.toFixed(2),
        motif,...autorisation,
      });
      setOverride(updated);
      setSuccess("Remboursement enregistré et répercuté sur la caisse.");audit.refresh();
      onChanged?.(updated);
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handlePdf() {
    if (!facture || pdfBusy) return;
    setPdfBusy(true);
    setError("");
    try {
      if(canManage) await factureApi.downloadPdf(facture.id, facture.numeroFacture);
      else await factureApi.downloadAddition(facture.commandeId,facture.numeroFacture);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <Modal
      title={facture ? `Facture ${facture.numeroFacture}` : "Détail de la facture"}
      wide="xl"
      busy={busy}
      onClose={onClose}
    >
      <div className="min-w-0 space-y-5 p-4 sm:p-6">
        <ErrorNotice message={req.error} retry={req.refresh} />
        <ErrorNotice message={error} />
        <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
        {req.loading && !detail ? (
          <Loading />
        ) : (
          facture && (
            <>
              {/* En-tête */}
              <div
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-platelio-border bg-platelio-subtle/60 p-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <ReceiptText size={20} className="text-platelio-primary" />
                    <strong className="break-all text-lg">{facture.numeroFacture}</strong>
                    <FactureStatusBadge statut={facture.statut} />
                  </div>
                  <p className="text-xs text-platelio-muted">
                    Émise le {formatDate(facture.dateEmission, true)}
                    {detail.numeroCommande ? ` · Commande ${detail.numeroCommande}` : ` · Commande #${facture.commandeId}`}
                    {detail.modeConsommation ? ` · ${modeLabels[detail.modeConsommation] || detail.modeConsommation}` : ""}
                    {detail.statutCommande ? ` · ${orderStatusLabels[detail.statutCommande] || detail.statutCommande}` : ""}
                  </p>
                </div>
                {(canManage || role===ROLES.SERVEUR) && (
                  <button
                    type="button"
                    disabled={pdfBusy}
                    className={secondaryButton}
                    onClick={handlePdf}
                  >
                    <Download size={16} /> {pdfBusy ? "Génération…" : "Télécharger PDF"}
                  </button>
                )}
              </div>
              {/* Totaux */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className={`${panelStyle} p-4`}>
                  <p className="text-xs font-semibold text-platelio-muted">Sous-total</p>
                  <strong className="mt-1 block text-xl">{formatPrice(facture.sousTotal)}</strong>
                  {Number(facture.montantRemises) > 0 && (
                    <p className="mt-1 text-xs font-semibold text-emerald-700">
                      Remise : -{formatPrice(facture.montantRemises)}
                    </p>
                  )}
                  {Number(facture.fraisReservation)>0&&<p className="mt-1 text-xs text-platelio-muted">Réservation : {formatPrice(facture.fraisReservation)}</p>}
                  {Number(facture.fraisLivraison) > 0 && (
                    <p className="mt-1 text-xs text-platelio-muted">
                      Livraison : {formatPrice(facture.fraisLivraison)}
                    </p>
                  )}
                </div>
                <div className={`${panelStyle} p-4`}>
                  <p className="text-xs font-semibold text-platelio-muted">Total net à payer</p>
                  <strong className="mt-1 block text-2xl text-platelio-primary">
                    {formatPrice(facture.montantNetAPayer)}
                  </strong>
                  <p className="mt-1 text-xs text-platelio-muted">
                    Payé : {formatPrice(facture.montantPaye)}
                  </p>
                </div>
                <div className={`${panelStyle} p-4`}>
                  <p className="text-xs font-semibold text-platelio-muted">Reste à payer</p>
                  <strong
                    className={`mt-1 block text-2xl ${
                      reste > 0 ? "text-amber-700" : "text-emerald-700"
                    }`}
                  >
                    {formatPrice(reste)}
                  </strong>
                </div>
              </div>
              {/* Code promotionnel global */}
              {canApplyPromo && (
                <form
                  onSubmit={applyPromo}
                  className="flex flex-wrap items-end gap-3 rounded-2xl border border-platelio-border bg-white p-4"
                >
                  <div className="min-w-[200px] flex-1">
                    <Field label="Appliquer un code promotionnel global">
                      <input
                        type="text"
                        maxLength={30}
                        disabled={busy}
                        className={inputStyle}
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value)}
                        placeholder="Ex. BIENVENUE10"
                      />
                    </Field>
                  </div>
                  <button
                    type="submit"
                    disabled={busy || !promoCode.trim()}
                    className={secondaryButton}
                  >
                    <Tag size={16} /> Appliquer
                  </button>
                  {facture.promotionId!=null && <button type="button" className={secondaryButton} disabled={busy} onClick={removePromo}>Retirer le code</button>}
                </form>
              )}
              {/* Formulaire d'encaissement */}
              {canEncaisser && (
                <form
                  onSubmit={submitPaiement}
                  className="grid gap-4 rounded-2xl border border-platelio-peach bg-platelio-accent-soft/40 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-bold">
                      <Wallet size={18} className="text-platelio-primary" /> Enregistrer un paiement
                    </h3>
                    <span className="text-xs font-semibold text-platelio-muted">
                      Reste dû : {formatPrice(reste)}
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Montant (MAD)">
                      <input
                        type="text"
                        inputMode="decimal"
                        disabled={busy}
                        className={inputStyle}
                        value={payMontant}
                        onChange={(e) => setPayMontant(e.target.value)}
                        placeholder={reste.toFixed(2)}
                      />
                    </Field>
                    <Field label="Mode de paiement">
                      <select
                        className={inputStyle}
                        disabled={busy}
                        value={payMode}
                        onChange={(e) => setPayMode(e.target.value)}
                      >
                        {MODE_PAIEMENTS.map((m) => (
                          <option key={m} value={m}>
                            {MODE_PAIEMENT_LABELS[m]}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Référence (optionnelle)">
                      <input
                        type="text"
                        maxLength={80}
                        disabled={busy}
                        className={inputStyle}
                        value={payRef}
                        onChange={(e) => setPayRef(e.target.value)}
                        placeholder={payMode === "ESPECES" ? "—" : "N° transaction / TPE"}
                      />
                    </Field>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-platelio-muted">
                      Laissez le montant vide pour solder la totalité ({formatPrice(reste)}).
                    </p>
                    <button type="submit" disabled={busy} className={primaryButton}>
                      <CreditCard size={16} />
                      {" "}
                      {busy ? "Enregistrement…" : "Encaisser ce montant"}
                    </button>
                  </div>
                </form>
              )}
              {canManage&&<>
                <ErrorNotice message={audit.error} />
                {audit.data?.length>0&&<section className="space-y-2">
                <h3 className="font-bold">Autorisations de remboursement</h3>
                {audit.data.map(a=><div key={a.id} className="rounded-xl border border-red-200 p-3 text-sm"><strong className="text-red-700">
                {formatPrice(a.montant)}
              </strong> · Paiement #{a.paiementId} · {formatDate(a.date,true)}<p>
                {a.motif}
              </p><p>Caissier : {a.caissier||"—"} · Responsable : {a.responsable||"—"} · Serveur : {a.serveur||"—"}</p></div>)}
              </section>}
              </>}
              {/* Historique des paiements */}
              <section className="space-y-3">
                <h3 className="text-base font-bold">
                  Historique des paiements ({paiements.length})
                </h3>
                {paiements.length === 0 ? (
                  <p
                    className="rounded-2xl border border-platelio-border bg-platelio-subtle/40 px-4 py-6 text-center text-sm text-platelio-muted"
                  >
                    Aucun paiement enregistré pour cette facture.
                  </p>
                ) : (
                  <div className="grid gap-3">
                    {paiements.map((p) => (
                      <PaiementRow
                        key={p.id}
                        paiement={p}
                        isAdmin={isAdmin && detail.statutCommande==="TERMINEE"}
                        busy={busy}
                        onRefund={handleRefund}
                      />
                    ))}
                  </div>
                )}
              </section>
            </>
          )
        )}
      </div>
    </Modal>
  );
}
