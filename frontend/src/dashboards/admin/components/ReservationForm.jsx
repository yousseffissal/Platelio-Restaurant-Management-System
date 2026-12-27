import { useEffect, useState } from "react";
import { Search, UserPlus, UserRound, X } from "lucide-react";
import { createReservation, getAvailableTables, searchClients } from "../api/salleApi";
import { ErrorNotice, Field } from "./AdminUI";
import { SalleModal } from "./SalleUI";
import { addTwoHours, toLocalISO } from "../salleUtils";
import { errorMessage } from "../utils";
import { inputStyle, primaryButton, secondaryButton } from "../styles";

const EMPTY_CLIENT = { prenom: "", nom: "", telephone: "", email: "" };

export default function ReservationForm({ onClose, onSaved }) {
  const [values, setValues] = useState({ dateHeure: "", personnes: 2, tableId: "", notes: "" });
  const [clientMode, setClientMode] = useState("existing");
  const [client, setClient] = useState(null);
  const [newClient, setNewClient] = useState(EMPTY_CLIENT);
  const [query, setQuery] = useState("");
  const [searchResult, setSearchResult] = useState({ query: "", items: [] });
  const trimmedQuery = query.trim();
  const hasSearched = trimmedQuery.length >= 2 && searchResult.query === trimmedQuery;
  const results = hasSearched ? searchResult.items : [];
  const [tableResult, setTableResult] = useState(null);
  const tableKey = `${values.dateHeure}|${values.personnes}`;
  const available = tableResult?.key === tableKey ? tableResult.items : [];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (e) => {
    const value = e.target.value;
    setValues((v) => ({ ...v, [key]: value, ...(["dateHeure", "personnes"].includes(key) ? { tableId: "" } : {}) }));
  };

  const setNewField = (key) => (e) => {
    const value = e.target.value;
    setNewClient((c) => ({ ...c, [key]: value }));
  };

  function switchMode(mode) {
    setClientMode(mode);
    setError("");
  }

  function switchToNewFromQuery() {
    const looksLikePhone = /^[\d\s+().-]+$/.test(trimmedQuery);
    setNewClient((prev) => ({
      ...prev,
      telephone: looksLikePhone ? trimmedQuery : prev.telephone,
      nom: !looksLikePhone && trimmedQuery ? trimmedQuery : prev.nom,
    }));
    setClient(null);
    setError("");
    setClientMode("new");
  }

  useEffect(() => {
    if (clientMode !== "existing" || trimmedQuery.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      searchClients(trimmedQuery)
        .then((items) => !cancelled && setSearchResult({ query: trimmedQuery, items }))
        .catch(() => !cancelled && setSearchResult({ query: trimmedQuery, items: [] }));
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [clientMode, trimmedQuery]);

  useEffect(() => {
    if (!values.dateHeure || Number(values.personnes) < 1) return;
    let cancelled = false;
    getAvailableTables(values.dateHeure, addTwoHours(values.dateHeure), Number(values.personnes))
      .then((list) => {
        if (cancelled) return;
        setTableResult({ key: tableKey, items: list });
        setValues((v) => (list.some((t) => String(t.id) === v.tableId) ? v : { ...v, tableId: "" }));
      })
      .catch(() => !cancelled && setTableResult({ key: tableKey, items: [] }));
    return () => { cancelled = true; };
  }, [values.dateHeure, values.personnes, tableKey]);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;

    let clientPayload;
    if (clientMode === "existing") {
      if (!client) {
        setError("Sélectionnez un client existant ou passez à l'onglet Nouveau client.");
        return;
      }
      clientPayload = { clientId: client.id, nouveauClient: null };
    } else {
      if (!newClient.prenom.trim() || !newClient.nom.trim()) {
        setError("Renseignez le prénom et le nom du client.");
        return;
      }
      if (newClient.email.trim() && !newClient.email.includes("@")) {
        setError("Adresse email invalide.");
        return;
      }
      clientPayload = {
        clientId: null,
        nouveauClient: {
          prenom: newClient.prenom.trim(),
          nom: newClient.nom.trim(),
          telephone: newClient.telephone.trim() || null,
          email: newClient.email.trim() || null,
          adresse: null,
        },
      };
    }

    setBusy(true);
    setError("");
    try {
      onSaved(await createReservation({
        ...clientPayload,
        tableId: values.tableId ? Number(values.tableId) : null,
        dateHeure: values.dateHeure,
        nombrePersonnes: Number(values.personnes),
        notes: values.notes.trim() || null,
      }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const tabClass = (active) =>
    `flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
      active
        ? "bg-white text-platelio-primary shadow-sm"
        : "text-platelio-muted hover:text-platelio-primary"
    }`;

  return (
    <SalleModal title="Nouvelle réservation" onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorNotice message={error} />
        <Field label="Client">
          <div className="mb-2 flex gap-1 rounded-xl bg-platelio-background/70 p-1">
            <button type="button" className={tabClass(clientMode === "existing")} onClick={() => switchMode("existing")}>
              <Search size={14} /> Client existant
            </button>
            <button type="button" className={tabClass(clientMode === "new")} onClick={() => switchMode("new")}>
              <UserPlus size={14} /> Nouveau client
            </button>
          </div>

          {clientMode === "existing" ? (
            client ? (
              <div className="flex items-center justify-between rounded-xl border border-platelio-panel bg-platelio-background/60 px-3 py-2.5 text-sm">
                <span className="flex min-w-0 flex-wrap items-center gap-2 font-semibold">
                  <UserRound size={17} className="text-platelio-primary" />
                  {`${client.prenom ?? ""} ${client.nom}`.trim()}
                  {client.telephone && <span className="font-normal text-platelio-muted">{client.telephone}</span>}
                </span>
                <button type="button" aria-label="Changer de client" onClick={() => setClient(null)} className="rounded-md p-1 text-platelio-muted hover:bg-white">
                  <X size={16} />
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="relative">
                  <Search size={17} className="pointer-events-none absolute left-3 top-3.5 text-platelio-muted-light" />
                  <input
                    className={`${inputStyle} pl-9`}
                    placeholder="Nom ou téléphone du client…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    maxLength={80}
                  />
                  {results.length > 0 && (
                    <ul className="absolute z-10 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-platelio-panel bg-white shadow-lg">
                      {results.map((c) => (
                        <li key={c.id}>
                          <button
                            type="button"
                            className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-platelio-background"
                            onClick={() => { setClient(c); setSearchResult({ query: "", items: [] }); setQuery(""); }}
                          >
                            <span className="font-medium">{`${c.prenom ?? ""} ${c.nom}`.trim()}</span>
                            <span className="text-xs text-platelio-muted">{c.telephone}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {hasSearched && results.length === 0 && (
                  <div className="flex items-center justify-between rounded-xl border border-dashed border-platelio-panel px-3 py-2 text-xs text-platelio-muted">
                    <span>Aucun client trouvé pour « {trimmedQuery} ».</span>
                    <button type="button" className="font-semibold text-platelio-primary hover:underline" onClick={switchToNewFromQuery}>
                      Créer ce client
                    </button>
                  </div>
                )}
              </div>
            )
          ) : (
            <div className="grid gap-3 rounded-xl border border-platelio-panel bg-platelio-background/40 p-3 sm:grid-cols-2">
              <input
                className={inputStyle}
                placeholder="Prénom *"
                required
                maxLength={80}
                value={newClient.prenom}
                onChange={setNewField("prenom")}
              />
              <input
                className={inputStyle}
                placeholder="Nom *"
                required
                maxLength={80}
                value={newClient.nom}
                onChange={setNewField("nom")}
              />
              <input
                className={inputStyle}
                placeholder="Téléphone *"
                required
                maxLength={20}
                value={newClient.telephone}
                onChange={setNewField("telephone")}
              />
              <input
                className={inputStyle}
                type="email"
                placeholder="Email (optionnel)"
                maxLength={120}
                value={newClient.email}
                onChange={setNewField("email")}
              />
            </div>
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date et heure">
            <input className={inputStyle} type="datetime-local" required min={toLocalISO(new Date())} value={values.dateHeure} onChange={set("dateHeure")} />
          </Field>
          <Field label="Personnes">
            <input className={inputStyle} type="number" min="1" max="50" required value={values.personnes} onChange={set("personnes")} />
          </Field>
        </div>
        <Field label="Table">
          <select className={inputStyle} value={values.tableId} onChange={set("tableId")} disabled={!values.dateHeure}>
            <option value="">{values.dateHeure ? "À attribuer plus tard" : "Choisissez d'abord la date"}</option>
            {available.map((t) => (
              <option key={t.id} value={t.id}>
                Table {t.numero} · {t.capacite} places{t.localisation ? ` · ${t.localisation}` : ""}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Notes">
          <textarea className={inputStyle} rows={2} maxLength={500} placeholder="Anniversaire, chaise bébé, allergie…" value={values.notes} onChange={set("notes")} />
        </Field>
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button type="button" className={secondaryButton} disabled={busy} onClick={onClose}>Annuler</button>
          <button type="submit" className={primaryButton} disabled={busy}>{busy ? "Création…" : "Créer la réservation"}</button>
        </div>
      </form>
    </SalleModal>
  );
}
