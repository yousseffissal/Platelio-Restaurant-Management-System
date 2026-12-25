import { useCallback, useMemo, useState } from "react";
import {
  Building2,
  ClipboardCheck,
  Lightbulb,
  PackagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Truck,
  X,
} from "lucide-react";
import {
  createCommandeFournisseur,
  createFournisseur,
  getCommandesFournisseurs,
  getFournisseurs,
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
import { errorMessage } from "../utils";
import {
  inputStyle,
  primaryButton,
  secondaryButton,
  tableCell,
  tableHead,
} from "../styles";

const STATUTS = [
  "BROUILLON",
  "ENVOYEE",
  "EN_COURS",
  "LIVREE_PARTIELLE",
  "LIVREE",
  "ANNULEE",
];

function CountCard({ label, value, icon: Icon, tone }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-platelio-panel bg-white p-4 sm:p-5">
      <span
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tone}`}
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

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-platelio-border bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-platelio-border px-5 py-4">
          <h2 className="text-lg font-semibold text-platelio-dark">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-platelio-muted hover:bg-platelio-subtle"
            aria-label="Fermer"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function formatMoney(v) {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return "—";
  return `${new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(v))} DH`;
}

export default function Fournisseurs() {
  const [tab, setTab] = useState("fournisseurs"); // fournisseurs | commandes | suggestions
  const [search, setSearch] = useState("");
  const [statutFilter, setStatutFilter] = useState("");
  const [fournisseurFilter, setFournisseurFilter] = useState("");

  const [success, setSuccess] = useState("");
  const [mutationError, setMutationError] = useState("");
  const [busy, setBusy] = useState(false);

  // Modals
  const [fournisseurModal, setFournisseurModal] = useState(null); // { item } ou { item: null }
  const [commandeModal, setCommandeModal] = useState(false);
  const [receptionModal, setReceptionModal] = useState(null); // commande

  // Données
  const {
    data: fournisseursData,
    error: fournisseursError,
    loading: fournisseursLoading,
    refresh: refreshFournisseurs,
  } = useRequest(getFournisseurs);

  const commandesFetcher = useCallback(
    (signal) =>
      getCommandesFournisseurs(
        { statut: statutFilter, fournisseurId: fournisseurFilter },
        signal,
      ),
    [statutFilter, fournisseurFilter],
  );

  const {
    data: commandesData,
    error: commandesError,
    loading: commandesLoading,
    refresh: refreshCommandes,
  } = useRequest(commandesFetcher);

  const {
    data: suggestionsData,
    error: suggestionsError,
    loading: suggestionsLoading,
    refresh: refreshSuggestions,
  } = useRequest(getSuggestionsCommandes);

  const fournisseurs = fournisseursData ?? [];
  const commandes = commandesData ?? [];
  const suggestions = suggestionsData ?? [];

  const filteredFournisseurs = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("fr");
    if (!q) return fournisseurs;
    return fournisseurs.filter((f) =>
      [f.raisonSociale, f.nom, f.email, f.telephone]
        .filter(Boolean)
        .some((v) => String(v).toLocaleLowerCase("fr").includes(q)),
    );
  }, [fournisseurs, search]);

  function refreshAll() {
    refreshFournisseurs();
    refreshCommandes();
    refreshSuggestions();
  }

  async function handleSaveFournisseur(e) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    const payload = {
      raisonSociale: String(form.get("raisonSociale") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      telephone: String(form.get("telephone") ?? "").trim(),
      adresse: String(form.get("adresse") ?? "").trim(),
    };
    setBusy(true);
    setMutationError("");
    try {
      if (fournisseurModal?.item?.id) {
        await updateFournisseur(fournisseurModal.item.id, payload);
        setSuccess("Fournisseur mis à jour.");
      } else {
        await createFournisseur(payload);
        setSuccess("Fournisseur créé.");
      }
      setFournisseurModal(null);
      refreshFournisseurs();
    } catch (err) {
      setMutationError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateCommande(e) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    const payload = {
      fournisseurId: Number(form.get("fournisseurId")),
      notes: String(form.get("notes") ?? "").trim(),
      lignes: [],
    };
    setBusy(true);
    setMutationError("");
    try {
      await createCommandeFournisseur(payload);
      setSuccess("Commande fournisseur créée.");
      setCommandeModal(false);
      refreshCommandes();
      setTab("commandes");
    } catch (err) {
      setMutationError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleChangeStatut(commandeId, nouveauStatut) {
    if (busy || !nouveauStatut) return;
    setBusy(true);
    setMutationError("");
    try {
      await updateCommandeStatut(commandeId, nouveauStatut);
      setSuccess(`Statut mis à jour : ${nouveauStatut}.`);
      refreshCommandes();
    } catch (err) {
      setMutationError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleReception(e) {
    e.preventDefault();
    if (busy || !receptionModal) return;
    const form = new FormData(e.currentTarget);
    let lignes = [];
    const raw = String(form.get("lignesJson") ?? "").trim();
    if (raw) {
      try {
        lignes = JSON.parse(raw);
      } catch {
        setMutationError("JSON des lignes de réception invalide.");
        return;
      }
    }
    setBusy(true);
    setMutationError("");
    try {
      await receptionnerCommande(receptionModal.id, { lignes });
      setSuccess(`Commande #${receptionModal.id} réceptionnée.`);
      setReceptionModal(null);
      refreshCommandes();
    } catch (err) {
      setMutationError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeading
        title="Fournisseurs & Approvisionnement"
        description="Gérez vos partenaires, suivez les commandes fournisseurs et réceptionnez les livraisons."
      >
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={secondaryButton}
            onClick={() => {
              setMutationError("");
              setCommandeModal(true);
            }}
            disabled={!fournisseurs.length}
          >
            <PackagePlus size={18} /> Nouvelle commande
          </button>
          <button
            type="button"
            className={primaryButton}
            onClick={() => {
              setMutationError("");
              setFournisseurModal({ item: null });
            }}
          >
            <Plus size={19} /> Nouveau fournisseur
          </button>
        </div>
      </PageHeading>

      <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
      <ErrorNotice message={mutationError} />

      <div className="grid gap-3 sm:grid-cols-3">
        <CountCard
          label="Fournisseurs"
          value={fournisseurs.length}
          icon={Building2}
          tone="bg-platelio-cream text-platelio-primary"
        />
        <CountCard
          label="Commandes"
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

      {/* Onglets */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "fournisseurs", label: "Fournisseurs", icon: Building2 },
          { key: "commandes", label: "Commandes", icon: Truck },
          { key: "suggestions", label: "Suggestions", icon: Lightbulb },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={tab === key ? primaryButton : secondaryButton}
          >
            <Icon size={17} /> {label}
          </button>
        ))}
        <button
          type="button"
          className={`${secondaryButton} ml-auto`}
          onClick={refreshAll}
        >
          <RefreshCw size={17} /> Actualiser
        </button>
      </div>

      <Panel>
        {tab === "fournisseurs" && (
          <>
            <div className="border-b border-platelio-border p-4 sm:p-5">
              <Field label="Recherche">
                <div className="relative max-w-md">
                  <Search
                    size={17}
                    className="pointer-events-none absolute left-3 top-3.5 text-platelio-muted-light"
                  />
                  <input
                    className={`${inputStyle} pl-9`}
                    placeholder="Raison sociale, email, téléphone…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </Field>
            </div>
            {fournisseursLoading ? (
              <Loading />
            ) : fournisseursError ? (
              <div className="p-5">
                <ErrorNotice
                  message={fournisseursError}
                  retry={refreshFournisseurs}
                />
              </div>
            ) : !filteredFournisseurs.length ? (
              <Empty
                icon={Building2}
                title="Aucun fournisseur trouvé"
                description="Créez votre premier fournisseur pour commencer."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left">
                  <thead className="bg-platelio-subtle">
                    <tr>
                      <th className={tableHead}>Raison sociale</th>
                      <th className={tableHead}>Email</th>
                      <th className={tableHead}>Téléphone</th>
                      <th className={tableHead}>Adresse</th>
                      <th className={`${tableHead} text-right`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-platelio-border">
                    {filteredFournisseurs.map((f) => (
                      <tr
                        key={f.id}
                        className="hover:bg-platelio-background/70"
                      >
                        <td className={`${tableCell} font-semibold`}>
                          {f.raisonSociale ?? f.nom ?? `#${f.id}`}
                        </td>
                        <td className={tableCell}>{f.email || "—"}</td>
                        <td className={tableCell}>{f.telephone || "—"}</td>
                        <td className={tableCell}>{f.adresse || "—"}</td>
                        <td className={tableCell}>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              className={`${secondaryButton} px-3 text-xs`}
                              onClick={() => {
                                setMutationError("");
                                setFournisseurModal({ item: f });
                              }}
                            >
                              <Pencil size={15} /> Modifier
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {tab === "commandes" && (
          <>
            <div className="grid items-end gap-3 border-b border-platelio-border p-4 sm:grid-cols-2 sm:p-5">
              <Field label="Statut">
                <select
                  className={inputStyle}
                  value={statutFilter}
                  onChange={(e) => setStatutFilter(e.target.value)}
                >
                  <option value="">Tous les statuts</option>
                  {STATUTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Fournisseur">
                <select
                  className={inputStyle}
                  value={fournisseurFilter}
                  onChange={(e) => setFournisseurFilter(e.target.value)}
                >
                  <option value="">Tous les fournisseurs</option>
                  {fournisseurs.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.raisonSociale ?? f.nom ?? `#${f.id}`}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            {commandesLoading ? (
              <Loading />
            ) : commandesError ? (
              <div className="p-5">
                <ErrorNotice
                  message={commandesError}
                  retry={refreshCommandes}
                />
              </div>
            ) : !commandes.length ? (
              <Empty
                icon={Truck}
                title="Aucune commande fournisseur"
                description="Modifiez vos filtres ou créez une nouvelle commande."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-left">
                  <thead className="bg-platelio-subtle">
                    <tr>
                      <th className={tableHead}>ID</th>
                      <th className={tableHead}>Fournisseur</th>
                      <th className={tableHead}>Date</th>
                      <th className={tableHead}>Montant</th>
                      <th className={tableHead}>Statut</th>
                      <th className={`${tableHead} text-right`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-platelio-border">
                    {commandes.map((cmd) => (
                      <tr
                        key={cmd.id}
                        className="hover:bg-platelio-background/70"
                      >
                        <td className={`${tableCell} font-semibold`}>
                          #{cmd.id}
                        </td>
                        <td className={tableCell}>
                          {cmd.fournisseurNom ??
                            cmd.raisonSociale ??
                            cmd.fournisseurId ??
                            "—"}
                        </td>
                        <td className={tableCell}>
                          {cmd.dateCreation ?? cmd.date ?? "—"}
                        </td>
                        <td className={tableCell}>
                          {formatMoney(cmd.montantTotal)}
                        </td>
                        <td className={tableCell}>
                          <select
                            className={`${inputStyle} py-1 text-xs`}
                            value={cmd.statut ?? ""}
                            disabled={busy}
                            onChange={(e) =>
                              handleChangeStatut(cmd.id, e.target.value)
                            }
                          >
                            {STATUTS.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className={tableCell}>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              className={`${secondaryButton} px-3 text-xs`}
                              onClick={() => {
                                setMutationError("");
                                setReceptionModal(cmd);
                              }}
                            >
                              <ClipboardCheck size={15} /> Réceptionner
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {tab === "suggestions" && (
          <>
            {suggestionsLoading ? (
              <Loading />
            ) : suggestionsError ? (
              <div className="p-5">
                <ErrorNotice
                  message={suggestionsError}
                  retry={refreshSuggestions}
                />
              </div>
            ) : !suggestions.length ? (
              <Empty
                icon={Lightbulb}
                title="Aucune suggestion pour le moment"
                description="Vos stocks ne déclenchent aucune alerte de réapprovisionnement."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left">
                  <thead className="bg-platelio-subtle">
                    <tr>
                      {Object.keys(suggestions[0]).map((col) => (
                        <th key={col} className={tableHead}>
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-platelio-border">
                    {suggestions.map((s, idx) => (
                      <tr
                        key={s.id ?? s.ingredientId ?? idx}
                        className="hover:bg-platelio-background/70"
                      >
                        {Object.keys(suggestions[0]).map((col) => (
                          <td key={col} className={tableCell}>
                            {s[col] === null || s[col] === undefined
                              ? "—"
                              : typeof s[col] === "object"
                                ? JSON.stringify(s[col])
                                : String(s[col])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </Panel>

      {/* Modal Création / Modification Fournisseur */}
      {fournisseurModal && (
        <Modal
          title={
            fournisseurModal.item
              ? "Modifier le fournisseur"
              : "Nouveau fournisseur"
          }
          onClose={() => setFournisseurModal(null)}
        >
          <form onSubmit={handleSaveFournisseur} className="space-y-4">
            <Field label="Raison sociale">
              <input
                name="raisonSociale"
                required
                className={inputStyle}
                defaultValue={fournisseurModal.item?.raisonSociale ?? ""}
              />
            </Field>
            <Field label="Email">
              <input
                name="email"
                type="email"
                className={inputStyle}
                defaultValue={fournisseurModal.item?.email ?? ""}
              />
            </Field>
            <Field label="Téléphone">
              <input
                name="telephone"
                className={inputStyle}
                defaultValue={fournisseurModal.item?.telephone ?? ""}
              />
            </Field>
            <Field label="Adresse">
              <input
                name="adresse"
                className={inputStyle}
                defaultValue={fournisseurModal.item?.adresse ?? ""}
              />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className={secondaryButton}
                onClick={() => setFournisseurModal(null)}
              >
                Annuler
              </button>
              <button type="submit" className={primaryButton} disabled={busy}>
                {fournisseurModal.item ? "Enregistrer" : "Créer"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Nouvelle Commande */}
      {commandeModal && (
        <Modal
          title="Nouvelle commande fournisseur"
          onClose={() => setCommandeModal(false)}
        >
          <form onSubmit={handleCreateCommande} className="space-y-4">
            <Field label="Fournisseur">
              <select name="fournisseurId" required className={inputStyle}>
                <option value="">Choisir…</option>
                {fournisseurs.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.raisonSociale ?? f.nom ?? `#${f.id}`}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Notes (optionnel)">
              <input name="notes" className={inputStyle} />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className={secondaryButton}
                onClick={() => setCommandeModal(false)}
              >
                Annuler
              </button>
              <button type="submit" className={primaryButton} disabled={busy}>
                Créer la commande
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Réception */}
      {receptionModal && (
        <Modal
          title={`Réceptionner la commande #${receptionModal.id}`}
          onClose={() => setReceptionModal(null)}
        >
          <form onSubmit={handleReception} className="space-y-4">
            <Field label="Lignes réceptionnées (JSON)">
              <textarea
                name="lignesJson"
                rows={4}
                className={inputStyle}
                placeholder='[{"ingredientId": 1, "quantiteRecue": 10, "prixUnitaire": 25}]'
              />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className={secondaryButton}
                onClick={() => setReceptionModal(null)}
              >
                Annuler
              </button>
              <button type="submit" className={primaryButton} disabled={busy}>
                Valider la réception
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}