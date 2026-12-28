import { useMemo, useRef, useState } from "react";
import { Activity, ChefHat, CheckCircle2, Pencil, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import DataExplorer from "../../shared/DataExplorer";
import useOrderPoll from "../../../orders/useOrderPoll";
import { ADMIN_ROUTES } from "../../../routers/routePaths";
import { getPostesCuisine, savePosteCuisine, deletePosteCuisine } from "../api/postesApi";
import { Empty, ErrorNotice, Field, Loading, Modal, PageHeading, Panel, SuccessNotice } from "../components/AdminUI";
import { CountCard } from "../components/SalleUI";
import ConfirmDialog from "../components/ConfirmDialog";
import { typeLabel } from "../catalogueUtils";
import { errorMessage } from "../utils";
import { inputStyle, primaryButton, secondaryButton, tableCell, tableHead } from "../styles";

const TYPES = ["ENTREE", "PLAT", "DESSERT", "BOISSON", "ACCOMPAGNEMENT", "AUTRE"];
const charge = (p) => Number(p.chargeActuelle) || 0;

function PosteForm({ poste, onClose, onSaved }) {
  const [nom, setNom] = useState(poste?.nom ?? "");
  const [categorie, setCategorie] = useState(poste?.categorieAssociee ?? "PLAT");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const occupied = poste && charge(poste) > 0;

  async function submit(e) {
    e.preventDefault();
    if (lock.current) return;
    if (!nom.trim() || !TYPES.includes(categorie)) {
      setError("Indiquez un nom et une catégorie valide.");
      return;
    }
    lock.current = true;
    setBusy(true); setError("");
    try {
      await savePosteCuisine(poste?.id, { nom: nom.trim(), categorieAssociee: categorie });
      onSaved(poste ? "Le poste a été modifié." : "Le poste a été créé.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      lock.current = false; setBusy(false);
    }
  }

  return <Modal title={poste ? "Modifier le poste" : "Nouveau poste de cuisine"} onClose={onClose} busy={busy}>
    <form onSubmit={submit} className="space-y-4 p-5 sm:p-6">
      <ErrorNotice message={error} />
      <Field label="Nom du poste">
        <input
          className={inputStyle}
          required
          maxLength={60}
          value={nom}
          onChange={e => setNom(e.target.value)}
          placeholder="Ex. Cuisine chaude"
          disabled={busy}
        />
      </Field>
      <Field label="Catégorie associée">
        <select
          className={inputStyle}
          value={categorie}
          onChange={e => setCategorie(e.target.value)}
          disabled={busy || occupied}
        >
          {TYPES.map(t => <option key={t} value={t}>{typeLabel(t)}</option>)}
        </select>
      </Field>
      {occupied && <p className="text-sm text-amber-800">La catégorie reste inchangée tant que ce poste contient des préparations actives.</p>}
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <button type="button" className={secondaryButton} onClick={onClose} disabled={busy}>Annuler</button>
        <button type="submit" className={primaryButton} disabled={busy || !nom.trim()}><Save size={17} /> {busy ? "Enregistrement…" : "Enregistrer"}</button>
      </div>
    </form>
  </Modal>;
}

export default function PostesCuisine() {
  // Le même rafraîchissement silencieux que les commandes, sans remonter la page.
  const { data, loading, error, refresh, refreshing } = useOrderPoll(getPostesCuisine);
  const [type, setType] = useState("");
  const [state, setState] = useState("");
  const [form, setForm] = useState(null);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [success, setSuccess] = useState("");
  const deleteLock = useRef(false);

  const postes = data ?? [];
  const covered = new Set(postes.map(p => p.categorieAssociee));
  const missing = TYPES.filter(t => !covered.has(t));
  const active = postes.filter(p => charge(p) > 0).length;
  const total = postes.reduce((sum, p) => sum + charge(p), 0);
  const rows = useMemo(() => (data ?? []).filter(p =>
    (!type || p.categorieAssociee === type) &&
    (!state || (charge(p) > 0 ? "busy" : "free") === state)
  ), [data, type, state]);

  function saved(message) {
    setForm(null); setSuccess(message); refresh();
  }
  async function remove() {
    if (!selected || deleteLock.current) return;
    deleteLock.current = true;
    setBusy(true); setDeleteError("");
    try {
      await deletePosteCuisine(selected.id);
      setSelected(null); setSuccess("Le poste a été supprimé."); refresh();
    } catch (err) {
      setDeleteError(errorMessage(err));
    } finally {
      deleteLock.current = false; setBusy(false);
    }
  }
  const cols = [
    { label: "Nom du poste", key: "nom" },
    { label: "Catégorie de produit", value: p => typeLabel(p.categorieAssociee) },
    { label: "Lignes à préparer", key: "chargeActuelle" },
    { label: "Activité", value: p => charge(p) > 0 ? "En activité" : "Disponible" },
  ];

  return <div className="space-y-5">
    <PageHeading
      title="Postes de cuisine"
      description="Affectation des préparations par catégorie et suivi des lignes en attente ou en cours."
    >
      <Link to={ADMIN_ROUTES.INCIDENTS} className={secondaryButton}>Incidents</Link>
      <button type="button" className={primaryButton} onClick={() => setForm({ poste: null })}><Plus size={19} /> Nouveau poste</button>
    </PageHeading>
    <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
    <ErrorNotice message={error} retry={refresh} />
    {data && <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <CountCard
          label="Postes de cuisine"
          value={postes.length}
          icon={ChefHat}
          tone="bg-platelio-cream text-platelio-primary"
        />
        <CountCard
          label="Postes en activité"
          value={active}
          icon={Activity}
          tone="bg-amber-50 text-amber-700"
        />
        <CountCard
          label="Postes disponibles"
          value={postes.length - active}
          icon={CheckCircle2}
          tone="bg-emerald-50 text-emerald-700"
        />
        <CountCard
          label="Lignes à préparer"
          value={total}
          icon={ChefHat}
          tone="bg-sky-50 text-sky-700"
        />
      </div>
      {missing.length > 0 && <p
        role="status"
        className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
      >
        Catégories sans poste : {missing.map(typeLabel).join(", ")}. Leurs nouvelles préparations seront affichées sous « Sans poste ».
      </p>}
    </>}
    <Panel
      title="Répartition des postes"
      action={<button type="button" className={secondaryButton} onClick={refresh}><RefreshCw size={17} className={refreshing ? "animate-spin" : ""} /> Actualiser</button>}
    >
      <div className="grid gap-3 border-b border-platelio-border p-4 sm:grid-cols-2 sm:p-5">
        <Field label="Catégorie de produit">
          <select className={inputStyle} value={type} onChange={e => setType(e.target.value)}>
            <option value="">Toutes les catégories</option>
            {TYPES.map(t => <option key={t} value={t}>
              {typeLabel(t)}
            </option>)}
          </select>
        </Field>
        <Field label="Activité">
          <select className={inputStyle} value={state} onChange={e => setState(e.target.value)}>
            <option value="">Tous les postes</option>
            <option value="busy">En activité</option>
            <option value="free">Disponibles</option>
          </select>
        </Field>
      </div>
      {loading ? <Loading /> : data ? (
        postes.length === 0 ? <Empty
          icon={ChefHat}
          title="Aucun poste configuré"
          description="Créez un poste pour affecter les nouvelles préparations."
        /> :
          <DataExplorer
            rows={rows}
            key={type + state}
            placeholder="Nom du poste, catégorie…"
            columns={cols}
            exportName="postes-cuisine"
            searchValue={p => [
            p.nom,
            typeLabel(p.categorieAssociee),
            p.categorieAssociee
          ]}
          >
            {visible => <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left">
                <thead className="bg-platelio-subtle">
                  <tr>
                    {cols.map(c => <th key={c.label} scope="col" className={tableHead}>
                {c.label}
              </th>)}
                    <th scope="col" className={tableHead}>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-platelio-border">
                  {visible.map(p => <tr key={p.id} className="hover:bg-platelio-subtle/60">
                <td className={tableCell}>
                  <span className="flex items-center gap-2 font-bold">
                    <ChefHat size={19} className="text-platelio-primary" />
                    {p.nom}
                  </span>
                </td>
                <td className={tableCell}>{typeLabel(p.categorieAssociee)}</td>
                <td className={tableCell}><strong className="tabular-nums">{charge(p)}</strong></td>
                <td className={tableCell}>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${charge(p) > 0 ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700"}`}
                  >
                    {charge(p) > 0 ? "En activité" : "Disponible"}
                  </span>
                </td>
                <td className={tableCell}>
                  <div className="flex flex-wrap gap-2">
                    <button
                      className={secondaryButton + " !px-3"}
                      type="button"
                      aria-label={`Modifier ${p.nom}`}
                      onClick={() => setForm({ poste: p })}
                    ><Pencil size={16} /> Modifier</button>
                    <button
                      className={secondaryButton + " !px-3 text-red-700"}
                      type="button"
                      aria-label={`Supprimer ${p.nom}`}
                      title={charge(p) > 0 ? "Préparations actives" : "Supprimer"}
                      disabled={charge(p) > 0}
                      onClick={() => {
                    setDeleteError("");
                    setSelected(p);
                  }}
                    ><Trash2 size={16} /> Supprimer</button>
                  </div>
                </td>
              </tr>)}
                </tbody>
              </table>
            </div>}
          </DataExplorer>
      ) : <Empty icon={ChefHat} title="Postes indisponibles" description="Réessayez l’actualisation." />}
    </Panel>
    {form && <PosteForm poste={form.poste} onClose={() => setForm(null)} onSaved={saved} />}
    {selected && <ConfirmDialog
      title="Supprimer le poste"
      description={`Supprimer « ${selected.nom} » ? Un poste lié à une commande ne peut pas être supprimé, même si la préparation est terminée.${postes.filter(p => p.categorieAssociee === selected.categorieAssociee).length === 1 ? " C’est le dernier poste de cette catégorie." : ""}`}
      label="Supprimer"
      error={deleteError}
      busy={busy}
      onClose={() => setSelected(null)}
      onConfirm={remove}
    />}
  </div>;
}
