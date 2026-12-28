import { useState } from "react";
import { BadgePercent, CheckCircle2, Wallet, Pencil, Plus, RefreshCw } from "lucide-react";
import { getPromotionsGlobales, savePromotionGlobale, deletePromotionGlobale } from "../api/promotionGlobaleApi";
import useRequest from "../hooks/useRequest";
import { ErrorNotice, Field, Loading, Modal, PageHeading, Panel, SuccessNotice } from "../components/AdminUI";
import { CountCard } from "../components/SalleUI";
import { DataTable } from "../../shared/DataExplorer";
import { errorMessage } from "../utils";
import { inputStyle, primaryButton, secondaryButton } from "../styles";

const labels = { ACTIVE: "Active", INACTIVE: "Désactivée", PLANIFIEE: "Planifiée", EXPIREE: "Expirée" };
const tones = {
  ACTIVE: "bg-emerald-50 text-emerald-700",
  INACTIVE: "bg-stone-100 text-stone-600",
  PLANIFIEE: "bg-sky-50 text-sky-700",
  EXPIREE: "bg-amber-50 text-amber-700"
};
const money = value => Number(value ?? 0).toLocaleString("fr-MA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " MAD";
const date = value => value ? new Date(value).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "Sans expiration";
const localNow = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const columns = [
  {
    key: "code",
    label: "Code",
    render: p => <span className="font-bold tracking-wide text-platelio-primary">
    {p.code}
  </span>
  },
  { key: "libelle", label: "Libellé" },
  {
    key: "pourcentageRemise",
    label: "Remise (%)",
    value: p => Number(p.pourcentageRemise),
    render: p => `${p.pourcentageRemise} %`
  },
  { key: "debut", label: "Début de validité", value: p => date(p.debut) },
  { key: "fin", label: "Fin de validité", value: p => date(p.fin) },
  {
    key: "statut",
    label: "État",
    value: p => labels[p.statut] ?? p.statut,
    render: p => <span
    className={`rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${tones[p.statut] ?? tones.INACTIVE}`}
  >
    {labels[p.statut] ?? p.statut}
  </span>
  },
  { key: "utilisations", label: "Factures associées" },
  { key: "totalRemises", label: "Remises accordées (MAD)", render: p => money(p.totalRemises) },
];

export default function PromotionsGlobales() {
  const { data, loading, error, refresh } = useRequest(getPromotionsGlobales);
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState(null);
  const [success, setSuccess] = useState("");
  const [mutationError,setMutationError]=useState("");
  async function remove(p){
    if(!window.confirm("Supprimer le code "+p.code+" ?"))return;
    try{
    await deletePromotionGlobale(p.id);
    refresh();
    setSuccess("Code supprimé.");
  }catch(err){
    setMutationError(errorMessage(err));
  }
  }
  const all = data ?? [];
  const rows = all.filter(p => !filter || p.statut === filter);

  return <div className="space-y-5">
    <PageHeading
      title="Codes promotionnels globaux"
      description="Créez des remises applicables aux factures, hors frais de livraison."
    >
      <div className="flex flex-wrap gap-2">
        <button type="button" className={secondaryButton} onClick={refresh}><RefreshCw size={17} /> Actualiser</button>
        <button type="button" className={primaryButton} onClick={() => setForm({})}><Plus size={18} /> Nouveau code</button>
      </div>
    </PageHeading>
    <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
    <ErrorNotice message={error||mutationError} retry={refresh} />
    {loading ? <Loading/> : data && <>
      <div className="grid gap-3 sm:grid-cols-3">
        <CountCard
          label="Codes actifs"
          value={all.filter(p => p.statut === "ACTIVE").length}
          icon={BadgePercent}
          tone="bg-platelio-cream text-platelio-primary"
        />
        <CountCard
          label="Factures associées"
          value={all.reduce((n,p) => n + p.utilisations, 0)}
          icon={CheckCircle2}
          tone="bg-emerald-50 text-emerald-700"
        />
        <CountCard
          label="Remises accordées"
          value={money(all.reduce((n,p) => n + Number(p.totalRemises), 0))}
          icon={Wallet}
          tone="bg-amber-50 text-amber-700"
        />
      </div>
      <Panel>
        <div className="flex flex-wrap items-end gap-3 border-b border-platelio-border p-4 sm:p-5">
          <Field label="État">
            <select className={inputStyle} value={filter} onChange={e => setFilter(e.target.value)}>
              <option value="">Tous les états</option>
              {Object.entries(labels).map(([value,label]) => <option key={value} value={value}>
                {label}
              </option>)}
            </select>
          </Field>
        </div>
        <DataTable
          rows={rows}
          columns={columns}
          exportName="promotions-globales"
          placeholder="Rechercher un code, un libellé…"
          empty="Aucun code promotionnel."
          actions={p => <div className="flex flex-wrap gap-2">
            <button type="button" className={secondaryButton} onClick={() => setForm(p)}><Pencil size={15} /> Modifier</button>
            <button type="button" className={secondaryButton} onClick={()=>remove(p)}>Supprimer</button>
          </div>}
        />
        <p className="px-5 py-3 text-xs text-platelio-muted">Les indicateurs excluent les factures annulées et intégralement remboursées. Les remises sont celles enregistrées sur les factures, y compris celles non encore payées.</p>
      </Panel>
    </>}
    {form && <PromotionForm
      key={form.id ?? "new"}
      promotion={form}
      onClose={() => setForm(null)}
      onSaved={() => {
        setForm(null);
        setSuccess("Le code promotionnel a été enregistré.");
        refresh();
      }}
    />}
  </div>;
}

function PromotionForm({ promotion, onClose, onSaved }) {
  const [values, setValues] = useState({
    code: promotion.code ?? "",
    libelle: promotion.libelle ?? "",
    pourcentageRemise: promotion.pourcentageRemise ?? "",
    debut: promotion.debut ?? localNow(),
    fin: promotion.fin ?? "",
    active: promotion.active ?? true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key, value) => setValues(v => ({ ...v, [key]: value }));
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      await savePromotionGlobale(promotion.id, { ...values, code: values.code.trim(), libelle: values.libelle.trim(),
        pourcentageRemise: Number(values.pourcentageRemise), fin: values.fin || null });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally { setBusy(false); }
  }
  return <Modal
    title={promotion.id ? "Modifier le code" : "Nouveau code promotionnel"}
    onClose={onClose}
    busy={busy}
  >
    <form className="space-y-4 p-4 sm:p-6" onSubmit={submit}>
      <ErrorNotice message={error} />
      <Field label="Code promotionnel">
        <input
          className={inputStyle}
          required
          maxLength={30}
          pattern="[A-Za-z0-9_\-]+"
          disabled={!!promotion.id || busy}
          value={values.code}
          onChange={e => set("code", e.target.value.toUpperCase())}
          placeholder="BIENVENUE10"
        />
      </Field>
      <Field label="Libellé">
        <input
          className={inputStyle}
          maxLength={120}
          required
          disabled={busy}
          value={values.libelle}
          onChange={e => set("libelle", e.target.value)}
          placeholder="Offre de bienvenue"
        />
      </Field>
      <Field label="Pourcentage de remise">
        <input
          className={inputStyle}
          required
          type="number"
          min="0.01"
          max="100"
          step="0.01"
          disabled={busy}
          value={values.pourcentageRemise}
          onChange={e => set("pourcentageRemise", e.target.value)}
        />
      </Field>
      <Field label="Début de validité">
        <input
          className={inputStyle}
          type="datetime-local"
          step="1"
          required
          disabled={busy}
          value={values.debut}
          onChange={e => set("debut", e.target.value)}
        />
      </Field>
      <Field label="Fin de validité (facultative)">
        <input
          className={inputStyle}
          type="datetime-local"
          step="1"
          min={values.debut}
          disabled={busy}
          value={values.fin}
          onChange={e => set("fin", e.target.value)}
        />
      </Field>
      <label className="flex items-center gap-2 text-sm font-semibold"><input
        type="checkbox"
        disabled={busy}
        checked={values.active}
        onChange={e => set("active", e.target.checked)}
      /> Code activé</label>
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <button type="button" disabled={busy} className={secondaryButton} onClick={onClose}>Annuler</button>
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
    </form>
  </Modal>;
}
