import { unitMoney } from "../dashboards/shared/stockFormat";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { CheckCircle2, Printer, Truck, XCircle } from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import { ErrorNotice, Loading, Panel } from "../dashboards/admin/components/AdminUI";
import { primaryButton, secondaryButton } from "../dashboards/admin/styles";
import ENDPOINTS from "../tools/Endpoints";

const baseURL = (import.meta.env.VITE_API_URL || "http://localhost:8080").replace(/\/+$/, "").replace(/\/api$/, "");
const money = (v) => Number(v).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " DH";
async function request(path, body, signal) {
  // Pas de JWT client ou employé. Le jeton n'est jamais placé dans l'URL HTTP.
  const response = await fetch(baseURL + path, {
    method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body), cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Impossible de consulter cette demande.");
  return data;
}

export default function SupplierResponse() {
  const { hash } = useLocation();
  const token = hash.slice(1);
  const [bon, setBon] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState("");
  const charger = useCallback(async (signal) => {
    setLoading(true); setError(""); setBon(null);
    try {
      if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new Error("Lien invalide. Contactez Platelio.");
      const data = await request(ENDPOINTS.FOURNISSEURS.CONSULTER_REPONSE, { token }, signal);
      if (!signal?.aborted) setBon(data);
    } catch (e) {
      if (!signal?.aborted) setError(e.message);
    } finally { if (!signal?.aborted) setLoading(false); }
  }, [token]);
  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => { if (!controller.signal.aborted) charger(controller.signal); });
    return () => controller.abort();
  }, [charger]);

  async function repondre() {
    if (!confirm || busyRef.current) return;
    busyRef.current = true; setBusy(true); setError("");
    try {
      setBon(await request(ENDPOINTS.FOURNISSEURS.REPONSE, { token, decision: confirm }));
      setConfirm("");
    } catch (e) {
      setError(e.message);
      setConfirm("");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <main
      className="supplier-print theme-admin min-h-screen bg-platelio-background px-4 py-8 text-platelio-dark sm:py-12 print:bg-white print:p-0 print:min-h-0"
    >
      <style>
        {`@media print {
        @page { size: A4; margin: 14mm; }
        .supplier-print, .supplier-print * { color: #000 !important; border-color: #000 !important; box-shadow: none !important; background-color: transparent !important; }
        .supplier-print img { filter: grayscale(1) contrast(2); }
      }`}
      </style>
      <div
        className="mx-auto max-w-3xl space-y-5 print:max-w-none print:border-t-4 print:border-black print:pt-5"
      >
        <header className="flex flex-wrap items-center justify-between gap-4">
          <BrandLogo variant="full-dark" className="h-auto w-40" />
          <span
            className="flex items-center gap-2 rounded-full border border-platelio-border bg-white px-4 py-2 text-xs font-semibold"
          ><Truck size={16} /> Approvisionnement</span>
        </header>
        <h1 className="text-3xl font-extrabold">Bon de commande</h1>
        <ErrorNotice message={error} retry={!busy ? () => charger() : undefined} />
        {loading ? <Loading /> : bon && <>
          <Panel className="print:border-0 print:shadow-none">
            <div className="space-y-5 p-5 sm:p-7 print:p-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-platelio-muted">Référence</p>
                  <h2 className="text-xl font-bold">
                    {bon.reference}
                  </h2>
                  <p className="mt-1 text-sm text-platelio-muted">
                    {bon.fournisseur}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className={secondaryButton + " print:hidden"}
                ><Printer size={17} /> Imprimer / PDF</button>
              </div>
              <div
                className="grid grid-cols-2 gap-4 rounded-xl bg-platelio-subtle p-4 text-sm print:break-inside-avoid print:border print:border-platelio-border"
              >
                <div>
                  <p className="text-platelio-muted">Date de commande</p>
                  <b>{bon.dateCreation}</b>
                </div>
                <div>
                  <p className="text-platelio-muted">Livraison souhaitée</p>
                  <b>
                    {bon.dateLivraisonPrevue || "À convenir"}
                  </b>
                </div>
              </div>
              <div className="divide-y divide-platelio-border">
                {bon.articles.map((a, i) => <div
                  key={i}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm print:break-inside-avoid"
                >
                  <div>
                    <p className="font-bold">{a.designation}</p>
                    <p className="text-platelio-muted">{a.quantite} {a.unite} × {unitMoney(a.prixUnitaire)}</p>
                  </div>
                  <b>{money(a.quantite * a.prixUnitaire)}</b>
                </div>)}
              </div>
              <div
                className="flex items-center justify-between border-t border-platelio-border pt-4 font-bold print:break-inside-avoid print:border-platelio-dark"
              >
                <span>Total commandé</span>
                <span className="text-xl text-platelio-primary">
                  {money(bon.montantTotal)}
                </span>
              </div>
            </div>
          </Panel>
          <section className="rounded-2xl border border-platelio-border bg-white p-5 print:hidden">
            {bon.statut === "ANNULEE" && bon.decision !== "REFUSEE" ? <p className="font-bold">Cette commande a été annulée par Platelio.</p>
              : bon.decision === "ACCEPTEE" ? <p className="flex items-center gap-2 font-bold text-emerald-700"><CheckCircle2 size={20} /> Demande acceptée. Merci !</p>
              : bon.decision === "REFUSEE" ? <p className="flex items-center gap-2 font-bold text-red-700"><XCircle size={20} /> Demande refusée.</p>
              : !bon.peutRepondre ? <p>Cette demande n’attend plus de réponse.</p>
              : <>
                <h2 className="font-bold">Votre réponse</h2>
                <p className="mt-1 text-sm text-platelio-muted">Acceptez si vous pouvez fournir les quantités et respecter les conditions indiquées. La réponse est définitive.</p>
                {confirm ? <div className="mt-4 space-y-3">
                  <p className="font-semibold">
                    {confirm === "ACCEPTEE" ? "Confirmer l’acceptation de ce bon ?" : "Confirmer le refus de ce bon ?"}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button disabled={busy} className={secondaryButton} onClick={() => setConfirm("")}>Retour</button>
                    <button disabled={busy} className={primaryButton} onClick={repondre}>
                      {busy ? "Envoi…" : "Confirmer"}
                    </button>
                  </div>
                </div> : <div className="mt-4 flex flex-wrap gap-2">
                  <button className={primaryButton} onClick={() => setConfirm("ACCEPTEE")}><CheckCircle2 size={18} /> Accepter</button>
                  <button className={secondaryButton} onClick={() => setConfirm("REFUSEE")}><XCircle size={18} /> Refuser</button>
                </div>}
              </>}
          </section>
        </>}
      </div>
    </main>
  );
}
