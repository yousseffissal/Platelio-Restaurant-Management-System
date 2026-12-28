import QrSearch from "../../../components/QrSearch";
import http from "../../../api/axios";
import DataExplorer from "../../shared/DataExplorer";
import { unitMoney } from "../../shared/stockFormat";
import { matchesSearch } from "../../shared/dataTools";
import { useCallback, useRef, useState } from "react";
import {
  Building2,
  ClipboardCheck,
  Copy,
  Eye,
  Lightbulb,
  Mail,
  PackagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Truck,
} from "lucide-react";
import {
  createCommandeFournisseur,
  createFournisseur,
  envoyerCommande,
  getCommandeFournisseurDetail,
  getCommandesFournisseurs,
  getFournisseurs,
  getIngredients,
  getSuggestionsCommandes,
  receptionnerCommande,
  updateCommandeStatut,
  updateFournisseur,
} from "../api/fournisseurApi";
import useRequest from "../hooks/useRequest";
import {
  Empty,
  ErrorNotice,
  Field,
  Loading,
  PageHeading,
  Panel,
  SuccessNotice,
} from "../components/AdminUI";
import Modal from "../../../components/Modal";
import { errorMessage, formatDate, localDate } from "../utils";
import {
  inputStyle,
  primaryButton,
  secondaryButton,
  tableCell,
  tableHead,
} from "../styles";
import SupplierCharts from "../components/SupplierCharts";

const STATUTS = {
  BROUILLON: "Brouillon",
  ENVOYEE: "Envoyée / transmise",
  PARTIELLEMENT_RECUE: "Partiellement reçue",
  RECUE: "Reçue",
  ANNULEE: "Annulée",
};
const MAIL = {
  EN_COURS: "Envoi en cours",
  SMTP_ACCEPTE: "Accepté par SMTP",
  ECHEC: "Envoi non confirmé",
  LIEN_MANUEL: "Lien manuel",
};
const DECISIONS = {
  EN_ATTENTE: "En attente",
  ACCEPTEE: "Acceptée",
  REFUSEE: "Refusée",
};
const money = (v) =>
  Number(v).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " DH";
const blankLine = () => ({ ingredientId: "", quantite: "", prixUnitaire: "" });
const dateUTC = (v) => (v ? new Date(v + "Z").toLocaleString("fr-FR") : "—");

function Badge({ children, tone = "neutral" }) {
  const cls = {
    neutral: "bg-platelio-subtle text-platelio-muted",
    success: "bg-emerald-50 text-emerald-700",
    error: "bg-red-50 text-red-700",
    waiting: "bg-amber-50 text-amber-700",
  }[tone];
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}
    >
      {children}
    </span>
  );
}
function Decision({ order }) {
  const i = order.invitation;
  if (!i)
    return order.statut === "BROUILLON" ? (
      "—"
    ) : (
      <Badge>Hors ligne / ancien bon</Badge>
    );
  const expired =
    i.decision === "EN_ATTENTE" && new Date(i.expireLe + "Z") <= new Date();
  if (order.statut === "ANNULEE" && i.decision === "EN_ATTENTE")
    return <Badge>Annulée</Badge>;
  return (
    <div className="space-y-1">
      <Badge
        tone={
          i.decision === "ACCEPTEE"
            ? "success"
            : i.decision === "REFUSEE"
              ? "error"
              : "waiting"
        }
      >
        {expired ? "Lien expiré" : DECISIONS[i.decision]}
      </Badge>
      <p className="text-xs text-platelio-muted">{MAIL[i.etatEnvoi]}</p>
    </div>
  );
}
function CountCard({ label, value, icon: Icon, tone }) {
  return (
    <div
      className="flex items-center gap-4 rounded-2xl border border-platelio-panel bg-white p-4 sm:p-5"
    >
      <span
        className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${tone}`}
      >
        <Icon size={23} />
      </span>
      <div>
        <p className="text-xs font-medium text-platelio-muted">{label}</p>
        <p className="mt-1 text-2xl font-bold">{value}</p>
      </div>
    </div>
  );
}
function Dialog({ children, ...props }) {
  return (
    <Modal appearance="admin" {...props}>
      <div className="space-y-4 p-5 sm:p-6">{children}</div>
    </Modal>
  );
}

function SupplierForm({ item, busy, onClose, onSave, error }) {
  return (
    <Dialog
      title={item ? "Modifier le fournisseur" : "Nouveau fournisseur"}
      busy={busy}
      onClose={onClose}
    >
      <ErrorNotice message={error} />
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          onSave({
            raisonSociale: String(f.get("raisonSociale")).trim(),
            adresse: String(f.get("adresse")).trim(),
            telephone: String(f.get("telephone")).trim(),
            email: String(f.get("email")).trim(),
            delaiLivraisonJours: Number(f.get("delaiLivraisonJours")),
          });
        }}
      >
        <Field label="Raison sociale">
          <input
            className={inputStyle}
            name="raisonSociale"
            required
            maxLength={150}
            defaultValue={item?.raisonSociale || ""}
          />
        </Field>
        <Field label="Email">
          <input
            className={inputStyle}
            name="email"
            type="email"
            maxLength={120}
            defaultValue={item?.email || ""}
          />
        </Field>
        <Field label="Téléphone">
          <input
            className={inputStyle}
            name="telephone"
            maxLength={20}
            defaultValue={item?.telephone || ""}
          />
        </Field>
        <Field label="Adresse">
          <input
            className={inputStyle}
            name="adresse"
            maxLength={255}
            defaultValue={item?.adresse || ""}
          />
        </Field>
        <Field label="Délai habituel (jours)">
          <input
            className={inputStyle}
            name="delaiLivraisonJours"
            type="number"
            min="0"
            max="365"
            required
            defaultValue={item?.delaiLivraisonJours ?? 1}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className={secondaryButton}
            disabled={busy}
            onClick={onClose}
          >
            Annuler
          </button>
          <button className={primaryButton} disabled={busy}>
            {busy ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
function NewOrder({
  fournisseurs,
  ingredients,
  initial,
  error,
  busy,
  onClose,
  onSave,
}) {
  const [rows, setRows] = useState(() =>
    initial
      ? [
          {
            ingredientId: String(initial.ingredientId),
            quantite: String(initial.quantiteSuggeree),
            prixUnitaire: "",
          },
        ]
      : [blankLine()],
  );
  const change = (index, key, value) =>
    setRows((prev) =>
      prev.map((r, i) => (i === index ? { ...r, [key]: value } : r)),
    );
  const total = rows.reduce(
    (sum, r) =>
      sum +
      Math.round(Number(r.quantite || 0) * Number(r.prixUnitaire || 0) * 100) /
        100,
    0,
  );
  return (
    <Dialog
      title="Nouvelle commande fournisseur"
      busy={busy}
      onClose={onClose}
      wide
    >
      <ErrorNotice message={error} />
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          onSave({
            fournisseurId: Number(form.get("fournisseurId")),
            dateLivraisonPrevue: form.get("dateLivraisonPrevue") || null,
            lignes: rows.map((r) => ({
              ingredientId: Number(r.ingredientId),
              quantite: r.quantite,
              prixUnitaire: r.prixUnitaire,
            })),
          });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Fournisseur">
            <select className={inputStyle} name="fournisseurId" required>
              <option value="">Choisir…</option>
              {fournisseurs.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.raisonSociale}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Livraison souhaitée (facultatif)">
            <input
              type="date"
              name="dateLivraisonPrevue"
              className={inputStyle}
              min={localDate()}
            />
          </Field>
        </div>
        <h3 className="font-bold">Ingrédients à commander</h3>
        {rows.map((r, index) => (
          <div
            key={index}
            className="space-y-3 rounded-xl border border-platelio-border p-3"
          >
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <Field label="Ingrédient">
                  <select
                    className={inputStyle}
                    required
                    value={r.ingredientId}
                    onChange={(e) =>
                      change(index, "ingredientId", e.target.value)
                    }
                  >
                    <option value="">Choisir…</option>
                    {ingredients
                      .filter(
                        (i) =>
                          String(i.id) === r.ingredientId ||
                          !rows.some((x) => x.ingredientId === String(i.id)),
                      )
                      .map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.designation} ({i.unite})
                        </option>
                      ))}
                  </select>
                </Field>
              </div>
              <button
                type="button"
                title="Retirer la ligne"
                aria-label="Retirer la ligne"
                className={secondaryButton}
                disabled={rows.length === 1 || busy}
                onClick={() =>
                  setRows((prev) => prev.filter((_, i) => i !== index))
                }
              >
                <Trash2 size={17} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Quantité">
                <input
                  className={inputStyle}
                  type="number"
                  min="0.001"
                  step="0.001"
                  max="1000000000"
                  required
                  value={r.quantite}
                  onChange={(e) => change(index, "quantite", e.target.value)}
                />
              </Field>
              <Field
                label={`Prix par ${ingredients.find(i=>String(i.id)===r.ingredientId)?.unite||"unité"} (DH)`}
              >
                <input
                  className={inputStyle}
                  type="number"
                  min="0"
                  step="0.000001"
                  max="99999999.99"
                  required
                  value={r.prixUnitaire}
                  onChange={(e) =>
                    change(index, "prixUnitaire", e.target.value)
                  }
                />
              </Field>
            </div>
          </div>
        ))}
        <button
          className={secondaryButton}
          type="button"
          disabled={busy || rows.length >= Math.min(ingredients.length, 100)}
          onClick={() => setRows((prev) => [...prev, blankLine()])}
        >
          <Plus size={17} /> Ajouter un ingrédient
        </button>
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-t border-platelio-border pt-4"
        >
          <strong>Total estimé : {money(total)}</strong>
          <button className={primaryButton} disabled={busy}>
            {busy ? "Création…" : "Créer le brouillon"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function ReceptionForm({ order, ingredients, busy, onSave, onBack }) {
  const remaining = order.lignes.filter((l) => Number(l.ecart) > 0);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onSave({
          lignes: remaining
            .filter((l) => Number(f.get(`q-${l.id}`)) > 0)
            .map((l) => ({
              ligneId: l.id,
              quantiteRecue: f.get(`q-${l.id}`),
              numeroLot: String(f.get(`lot-${l.id}`)).trim(),
              datePeremption: f.get(`date-${l.id}`) || null,
            })),
        });
      }}
    >
      <p className="text-sm text-platelio-muted">
        Saisissez les quantités réellement reçues, dans l’unité de l’inventaire.
        Une réception crée les lots et mouvements de stock.
      </p>
      {remaining.map((l) => (
        <div
          key={l.id}
          className="space-y-2 rounded-xl border border-platelio-border p-3"
        >
          <p className="font-bold">
            {ingredients.find((i) => i.id === l.ingredientId)?.designation ||
              `Ingrédient #${l.ingredientId}`}
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <Field
              label={`Quantité reçue (reste ${l.ecart} ${ingredients.find((i) => i.id === l.ingredientId)?.unite || ""})`}
            >
              <input
                name={`q-${l.id}`}
                type="number"
                className={inputStyle}
                min="0"
                max={l.ecart}
                step="0.001"
                defaultValue="0"
              />
            </Field>
            <Field label="N° de lot (si quantité > 0)">
              <input
                name={`lot-${l.id}`}
                className={inputStyle}
                maxLength={50}
              />
            </Field>
            <Field label="Péremption (facultatif)">
              <input
                name={`date-${l.id}`}
                type="date"
                min={localDate()}
                className={inputStyle}
              />
            </Field>
          </div>
        </div>
      ))}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          className={secondaryButton}
          disabled={busy}
          onClick={onBack}
        >
          Retour
        </button>
        <button className={primaryButton} disabled={busy}>
          {busy ? "Réception…" : "Valider la réception"}
        </button>
      </div>
    </form>
  );
}

function OrderDetail({ id, fournisseurs, ingredients, onClose, onChanged }) {
  const fetcher = useCallback(
    (signal) => getCommandeFournisseurDetail(id, signal),
    [id],
  );
  const req = useRequest(fetcher);
  const [override, setOverride] = useState(null);
  const order = override || req.data;
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [confirm, setConfirm] = useState("");
  const [reception, setReception] = useState(false);
  const [copied, setCopied] = useState(false);

  async function act(action) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    setLink("");
    setCopied(false);
    try {
      const result = await action();
      setOverride(result.commande || result);
      if (result.lien) setLink(result.lien);
      setMessage(result.message || "Commande mise à jour.");
      setConfirm("");
      setReception(false);
      onChanged();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  const invitation = order?.invitation;
  const canSend =
    order &&
    ["BROUILLON", "ENVOYEE"].includes(order.statut) &&
    (!invitation || invitation.decision === "EN_ATTENTE");
  const canReceive =
    order &&
    ["ENVOYEE", "PARTIELLEMENT_RECUE"].includes(order.statut) &&
    (!invitation || invitation.decision === "ACCEPTEE");
  const canCancel = order && ["BROUILLON", "ENVOYEE"].includes(order.statut);
  const supplier = fournisseurs.find((f) => f.id === order?.fournisseurId);
  return (
    <Dialog
      title={order ? order.reference : "Commande fournisseur"}
      onClose={onClose}
      busy={busy}
      wide
    >
      <ErrorNotice message={error || req.error} />
      {message && (
        <div
          role="status"
          className="rounded-xl bg-platelio-subtle p-3 text-sm"
        >
          {message}
        </div>
      )}
      {link && (
        <div className="space-y-2 rounded-xl border border-platelio-border p-3">
          <Field label="Lien privé à transmettre au fournisseur">
            <input
              className={inputStyle}
              value={link}
              readOnly
              onFocus={(e) => e.target.select()}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <button
              className={secondaryButton}
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  setCopied(true);
                } catch {
                  setError("Sélectionnez et copiez le lien manuellement.");
                }
              }}
            >
              <Copy size={16} /> {copied ? "Copié" : "Copier"}
            </button>
            <a
              className={secondaryButton}
              href={link}
              target="_blank"
              rel="noreferrer"
            >
              Ouvrir le lien
            </a>
          </div>
        </div>
      )}
      {!order ? (
        req.loading ? (
          <Loading />
        ) : (
          <button className={secondaryButton} onClick={req.refresh}>
            Réessayer
          </button>
        )
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-bold">
                {supplier?.raisonSociale ||
                  `Fournisseur #${order.fournisseurId}`}
              </p>
              <p className="text-sm text-platelio-muted">
                {supplier?.email || "Aucun email"} · Livraison souhaitée :{" "}
                {formatDate(order.dateLivraisonPrevue)}
              </p>
            </div>
            <Badge tone={order.statut === "RECUE" ? "success" : "neutral"}>
              {STATUTS[order.statut]}
            </Badge>
          </div>
          <div className="rounded-xl bg-platelio-subtle p-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <strong>Réponse du fournisseur</strong>
              <Decision order={order} />
            </div>
            {invitation && (
              <div className="mt-2 space-y-1 text-xs text-platelio-muted">
                <p>Destinataire : {invitation.destinataire || "Lien manuel"}</p>
                <p>Expiration : {dateUTC(invitation.expireLe)}</p>
                {invitation.reponduLe && (
                  <p>Réponse le {dateUTC(invitation.reponduLe)}</p>
                )}
              </div>
            )}
          </div>
          {reception ? (
            <ReceptionForm
              order={order}
              ingredients={ingredients}
              busy={busy}
              onBack={() => setReception(false)}
              onSave={(body) => {
                if (!body.lignes.length) {
                  setError("Indiquez au moins une quantité reçue.");
                  return;
                }
                if (body.lignes.some((l) => !l.numeroLot)) {
                  setError(
                    "Indiquez un numéro de lot pour chaque quantité reçue.",
                  );
                  return;
                }
                act(() => receptionnerCommande(id, body));
              }}
            />
          ) : (
            <>
              <DataExplorer
                rows={order.lignes}
                placeholder="Ingrédient, quantité…"
                searchValue={l=>[
                ingredients.find(x=>x.id===l.ingredientId)?.designation,
                l.quantiteCommandee,
                l.quantiteRecue,
                l.prixUnitaireAchat
              ]}
                columns={[
                {label:"Ingrédient",value:l=>ingredients.find(x=>x.id===l.ingredientId)?.designation??l.ingredientId},
                {label:"Quantité commandée",key:"quantiteCommandee"},
                {label:"Quantité reçue",key:"quantiteRecue"},
                {label:"Prix unitaire d’achat (DH)",key:"prixUnitaireAchat"}
              ]}
                exportName={"bon-"+order.reference}
              >
                {visible => <div className="overflow-x-auto">
                <table className="w-full min-w-[430px] text-left">
                  <thead className="bg-platelio-subtle">
                    <tr>
                      {[
                        "Ingrédient",
                        "Quantité commandée",
                        "Quantité reçue",
                        "Prix unitaire d’achat (DH)"
                      ].map(
                        (h) => (
                          <th key={h} className={tableHead}>
                            {h}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-platelio-border">
                    {visible.map((l) => {
                      const i = ingredients.find(
                        (x) => x.id === l.ingredientId,
                      );
                      return (
                        <tr key={l.id}>
                          <td className={tableCell}>
                            {i?.designation || `#${l.ingredientId}`}
                          </td>
                          <td className={tableCell}>
                            {l.quantiteCommandee} {i?.unite}
                          </td>
                          <td className={tableCell}>{l.quantiteRecue}</td>
                          <td className={tableCell}>
                            {unitMoney(l.prixUnitaireAchat)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>}
              </DataExplorer>
              <p className="text-right font-bold">
                Total :{" "}
                <span className="text-lg text-platelio-primary">
                  {money(order.montantTotal)}
                </span>
              </p>
              {confirm ? (
                <div className="space-y-3 rounded-xl border border-platelio-border p-3 text-sm">
                  <p>
                    {confirm === "send"
                      ? invitation
                        ? "Générer un nouveau lien invalidera le précédent. Continuer ?"
                        : "Créer le lien de réponse à transmettre au fournisseur ?"
                      : confirm === "manual"
                        ? "Confirmez uniquement si le fournisseur a accepté le bon par téléphone ou autrement."
                        : "Annuler définitivement ce bon ? Le lien ne permettra plus de répondre."}
                  </p>
                  <div className="flex justify-end gap-2">
                    <button
                      className={secondaryButton}
                      disabled={busy}
                      onClick={() => setConfirm("")}
                    >
                      Retour
                    </button>
                    <button
                      className={primaryButton}
                      disabled={busy}
                      onClick={() =>
                        act(() =>
                          confirm === "send"
                            ? envoyerCommande(id)
                            : updateCommandeStatut(
                                id,
                                confirm === "manual" ? "ENVOYEE" : "ANNULEE",
                              ),
                        )
                      }
                    >
                      {busy ? "Traitement…" : "Confirmer"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {canSend && (
                    <button
                      className={primaryButton}
                      onClick={() => setConfirm("send")}
                    >
                      <Mail size={17} />
                      {" "}
                      {invitation
                        ? "Renvoyer / nouveau lien"
                        : "Envoyer au fournisseur"}
                    </button>
                  )}
                  {order.statut === "BROUILLON" && (
                    <button
                      className={secondaryButton}
                      onClick={() => setConfirm("manual")}
                    >
                      Confirmée par téléphone
                    </button>
                  )}
                  {canReceive && (
                    <button
                      className={primaryButton}
                      onClick={() => {
                        setError("");
                        setReception(true);
                      }}
                    >
                      <ClipboardCheck size={17} /> Réceptionner
                    </button>
                  )}
                  {canCancel && (
                    <button
                      className={secondaryButton}
                      onClick={() => setConfirm("cancel")}
                    >
                      Annuler le bon
                    </button>
                  )}
                  <button
                    className={secondaryButton}
                    onClick={() => {
                      setOverride(null);
                      setError("");
                      req.refresh();
                    }}
                  >
                    <RefreshCw size={17} /> Actualiser
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </Dialog>
  );
}

export default function Fournisseurs() {
  const [tab, setTab] = useState("fournisseurs");
  const [search, setSearch] = useState("");
  const [statut, setStatut] = useState("");
  const [fournisseurId, setFournisseurId] = useState("");
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const f = useRequest(getFournisseurs);
  const i = useRequest(getIngredients);
  const s = useRequest(getSuggestionsCommandes);
  const fetcher = useCallback(
    (signal) => getCommandesFournisseurs({ statut, fournisseurId }, signal),
    [statut, fournisseurId],
  );
  const c = useRequest(fetcher);
  const fournisseurs = f.data || [],
    ingredients = i.data || [],
    commandes = c.data || [],
    suggestions = s.data || [];
  async function scanBon(ref){
    const {data}=await http.get("/api/commandes-fournisseurs/reference",{params:{ref:ref.replace(/^BON:/,"")}});
    setTab("commandes");
    setSelected(data.id);
  }
  const filtered = fournisseurs.filter((x) =>
    matchesSearch([x.raisonSociale, x.email, x.telephone, x.adresse, x.delaiLivraisonJours], search),
  );
  function showModal(value) {
    setError("");
    setModal(value);
  }
  function refresh() {
    f.refresh();
    i.refresh();
    s.refresh();
    c.refresh();
  }
  async function save(action, message, order = false) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await action();
      setSuccess(message);
      setModal(null);
      refresh();
      if (order) {
        setTab("commandes");
        setSelected(result.id);
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  const request = tab === "fournisseurs" ? f : tab === "commandes" ? c : s;
  return (
    <div className="space-y-5">
      <PageHeading
        title="Fournisseurs & Approvisionnement"
        description="Créez les bons, obtenez la réponse du fournisseur et réceptionnez les livraisons dans le stock."
      >
        <div className="flex flex-wrap gap-2">
          <button
            className={secondaryButton}
            disabled={!fournisseurs.length || !ingredients.length}
            onClick={() => showModal({ type: "commande" })}
          >
            <PackagePlus size={18} /> Nouvelle commande
          </button>
          <button
            className={primaryButton}
            onClick={() => showModal({ type: "fournisseur" })}
          >
            <Plus size={19} /> Nouveau fournisseur
          </button>
        </div>
      </PageHeading>
      <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
      {tab==="commandes"&&<QrSearch placeholder="Scanner le bon de commande" onScan={scanBon} />}
      <ErrorNotice message={i.error} retry={i.refresh} />
      {!modal && <ErrorNotice message={error} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <CountCard
          label="Fournisseurs"
          value={fournisseurs.length}
          icon={Building2}
          tone="bg-platelio-cream text-platelio-primary"
        />
        <CountCard
          label="Bons affichés"
          value={commandes.length}
          icon={Truck}
          tone="bg-emerald-50 text-emerald-700"
        />
        <CountCard
          label="Suggestions"
          value={suggestions.length}
          icon={Lightbulb}
          tone="bg-amber-50 text-amber-700"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {[
          ["fournisseurs", "Fournisseurs"],
          ["commandes", "Commandes"],
          ["suggestions", "Suggestions"],
        ].map(([key, label]) => (
          <button
            key={key}
            className={tab === key ? primaryButton : secondaryButton}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
        <button className={secondaryButton + " ml-auto"} onClick={refresh}>
          <RefreshCw size={17} /> Actualiser
        </button>
      </div>
      {tab === "commandes" &&
        !c.loading &&
        !c.error &&
        !f.loading &&
        !f.error && (
          <SupplierCharts fournisseurs={fournisseurs} commandes={commandes} />
        )}
      <Panel>
        {tab === "fournisseurs" && (
          <div className="border-b border-platelio-border p-4">
            <Field label="Recherche">
              <input
                className={inputStyle}
                placeholder="Nom, email, téléphone…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Field>
          </div>
        )}
        {tab === "commandes" && (
          <div className="grid gap-3 border-b border-platelio-border p-4 sm:grid-cols-2">
            <Field label="Statut">
              <select
                className={inputStyle}
                value={statut}
                onChange={(e) => setStatut(e.target.value)}
              >
                <option value="">Tous</option>
                {Object.entries(STATUTS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Fournisseur">
              <select
                className={inputStyle}
                value={fournisseurId}
                onChange={(e) => setFournisseurId(e.target.value)}
              >
                <option value="">Tous</option>
                {fournisseurs.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.raisonSociale}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
        {request.loading ? (
          <Loading />
        ) : request.error ? (
          <div className="p-4">
            <ErrorNotice message={request.error} retry={request.refresh} />
          </div>
        ) : tab === "fournisseurs" ? (
          !filtered.length ? (
            <Empty icon={Building2} title="Aucun fournisseur" />
          ) : (
            <DataExplorer
              rows={filtered}
              key={search}
              hideSearch
              columns={[
              {label:"Raison sociale",key:"raisonSociale"},
              {label:"E-mail",key:"email"},
              {label:"Téléphone",key:"telephone"},
              {label:"Délai de livraison (jours)",key:"delaiLivraisonJours"}
            ]}
              exportName="fournisseurs"
            >
              {visible => <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left">
                <thead className="bg-platelio-subtle">
                  <tr>
                    {[
                      "Raison sociale",
                      "Email",
                      "Téléphone",
                      "Délai de livraison (jours)",
                      "Actions",
                    ].map((h) => (
                      <th key={h} className={tableHead}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-platelio-border">
                  {visible.map((x) => (
                    <tr key={x.id}>
                      <td className={tableCell + " font-bold"}>
                        {x.raisonSociale}
                      </td>
                      <td className={tableCell}>{x.email || "—"}</td>
                      <td className={tableCell}>{x.telephone || "—"}</td>
                      <td className={tableCell}>{x.delaiLivraisonJours} j</td>
                      <td className={tableCell}>
                        <button
                          className={secondaryButton}
                          onClick={() =>
                            showModal({ type: "fournisseur", item: x })
                          }
                        >
                          <Pencil size={15} /> Modifier
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>}
            </DataExplorer>
          )
        ) : tab === "commandes" ? (
          !commandes.length ? (
            <Empty icon={Truck} title="Aucun bon de commande" />
          ) : (
            <DataExplorer
              rows={commandes}
              key={statut+fournisseurId}
              placeholder="Référence, fournisseur, montant, statut…"
              searchValue={x=>[
              x.reference,
              fournisseurs.find(y=>y.id===x.fournisseurId)?.raisonSociale,
              x.dateLivraisonPrevue,
              formatDate(x.dateLivraisonPrevue),
              x.montantTotal,
              STATUTS[x.statut],
              x.reponseStatut
            ]}
              columns={[
              {label:"Référence du bon",key:"reference"},
              {label:"Fournisseur",value:x=>fournisseurs.find(y=>y.id===x.fournisseurId)?.raisonSociale??x.fournisseurId},
              {label:"Livraison prévue",key:"dateLivraisonPrevue"},
              {label:"Montant du bon (DH)",key:"montantTotal"},
              {label:"Statut",value:x=>STATUTS[x.statut]}
            ]}
              exportName="commandes-fournisseurs"
            >
              {visible => <div className="overflow-x-auto">
              <table className="w-full min-w-[810px] text-left">
                <thead className="bg-platelio-subtle">
                  <tr>
                    {[
                      "Référence",
                      "Fournisseur",
                      "Livraison prévue",
                      "Montant du bon (DH)",
                      "Statut",
                      "Réponse",
                      "Actions",
                    ].map((h) => (
                      <th key={h} className={tableHead}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-platelio-border">
                  {visible.map((x) => (
                    <tr key={x.id}>
                      <td className={tableCell + " font-bold"}>
                        {x.reference}
                      </td>
                      <td className={tableCell}>
                        {fournisseurs.find((y) => y.id === x.fournisseurId)
                          ?.raisonSociale || `#${x.fournisseurId}`}
                      </td>
                      <td className={tableCell}>
                        {formatDate(x.dateLivraisonPrevue)}
                      </td>
                      <td className={tableCell}>{money(x.montantTotal)}</td>
                      <td className={tableCell}>
                        <Badge
                          tone={
                            x.statut === "RECUE"
                              ? "success"
                              : x.statut === "ANNULEE"
                                ? "error"
                                : "neutral"
                          }
                        >
                          {STATUTS[x.statut]}
                        </Badge>
                      </td>
                      <td className={tableCell}>
                        <Decision order={x} />
                      </td>
                      <td className={tableCell}>
                        <button
                          className={secondaryButton}
                          onClick={() => setSelected(x.id)}
                        >
                          <Eye size={16} /> Détails
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>}
            </DataExplorer>
          )
        ) : !suggestions.length ? (
          <Empty
            icon={Lightbulb}
            title="Aucune suggestion"
            description="Aucun ingrédient sous le seuil minimal."
          />
        ) : (
          <DataExplorer rows={suggestions} placeholder="Ingrédient, unité…">
            {visible => <div className="divide-y divide-platelio-border">
            {visible.map((x) => (
              <div
                className="flex flex-wrap items-center justify-between gap-3 p-4"
                key={x.ingredientId}
              >
                <div>
                  <p className="font-bold">{x.designation}</p>
                  <p className="text-sm text-platelio-muted">
                    Quantité suggérée : {x.quantiteSuggeree} {x.unite}
                  </p>
                </div>
                <button
                  className={secondaryButton}
                  disabled={!fournisseurs.length || !ingredients.length}
                  onClick={() => showModal({ type: "commande", initial: x })}
                >
                  <PackagePlus size={16} /> Commander
                </button>
              </div>
            ))}
          </div>}
          </DataExplorer>
        )}
      </Panel>
      {modal?.type === "fournisseur" && (
        <SupplierForm
          item={modal.item}
          busy={busy}
          error={error}
          onClose={() => setModal(null)}
          onSave={(body) =>
            save(
              () =>
                modal.item
                  ? updateFournisseur(modal.item.id, body)
                  : createFournisseur(body),
              "Fournisseur enregistré.",
            )
          }
        />
      )}
      {modal?.type === "commande" && (
        <NewOrder
          fournisseurs={fournisseurs}
          ingredients={ingredients}
          initial={modal.initial}
          busy={busy}
          error={error}
          onClose={() => setModal(null)}
          onSave={(body) =>
            save(() => createCommandeFournisseur(body), "Brouillon créé.", true)
          }
        />
      )}
      {selected !== null && (
        <OrderDetail
          key={selected}
          id={selected}
          fournisseurs={fournisseurs}
          ingredients={ingredients}
          onClose={() => setSelected(null)}
          onChanged={() => {
            c.refresh();
            i.refresh();
            s.refresh();
          }}
        />
      )}
    </div>
  );
}
