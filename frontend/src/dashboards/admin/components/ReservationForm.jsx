import { useEffect, useState } from "react";
import { Search, UserRound, X } from "lucide-react";
import { createReservation, getAvailableTables, searchClients } from "../api/salleApi";
import { ErrorNotice, Field } from "./AdminUI";
import { SalleModal } from "./SalleUI";
import { addTwoHours, toLocalISO } from "../salleUtils";
import { errorMessage } from "../utils";
import { inputStyle, primaryButton, secondaryButton } from "../styles";

export default function ReservationForm({ onClose, onSaved }) {
  const [values, setValues] = useState({ dateHeure: "", personnes: 2, tableId: "", notes: "" });
  const [client, setClient] = useState(null);
  const [query, setQuery] = useState("");
  const [searchResult, setSearchResult] = useState({ query: "", items: [] });
  const results = searchResult.query === query ? searchResult.items : [];
  const [tableResult, setTableResult] = useState(null);
  const tableKey = `${values.dateHeure}|${values.personnes}`;
  const available = tableResult?.key === tableKey ? tableResult.items : [];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (e) => {
    const value = e.target.value;
    setValues((v) => ({ ...v, [key]: value, ...(["dateHeure", "personnes"].includes(key) ? { tableId: "" } : {}) }));
  };

  useEffect(() => {
    if (query.trim().length < 2) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      searchClients(query.trim())
        .then((items) => !cancelled && setSearchResult({ query, items }))
        .catch(() => !cancelled && setSearchResult({ query, items: [] }));
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [query]);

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
    if (!client) { setError("Sélectionnez un client."); return; }
    setBusy(true);
    setError("");
    try {
      onSaved(await createReservation({
        clientId: client.id,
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

  return (
    <SalleModal title="Nouvelle réservation" onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorNotice message={error} />
        <Field label="Client">
          {client
            ? <div className="flex items-center justify-between rounded-xl border border-platelio-panel bg-platelio-background/60 px-3 py-2.5 text-sm">
                <span className="flex min-w-0 flex-wrap items-center gap-2 font-semibold"><UserRound size={17} className="text-platelio-primary" />{`${client.prenom ?? ""} ${client.nom}`.trim()}{client.telephone && <span className="font-normal text-platelio-muted">{client.telephone}</span>}</span>
                <button type="button" aria-label="Changer de client" onClick={() => setClient(null)} className="rounded-md p-1 text-platelio-muted hover:bg-white"><X size={16} /></button>
              </div>
            : <div className="relative">
                <Search size={17} className="pointer-events-none absolute left-3 top-3.5 text-platelio-muted-light" />
                <input className={`${inputStyle} pl-9`} placeholder="Nom ou téléphone du client…" value={query} onChange={(e) => setQuery(e.target.value)} maxLength={80} />
                {results.length > 0 && <ul className="absolute z-10 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-platelio-panel bg-white shadow-lg">
                  {results.map((c) => <li key={c.id}><button type="button" className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-platelio-background"
                    onClick={() => { setClient(c); setSearchResult({ query: "", items: [] }); setQuery(""); }}>
                    <span className="font-medium">{`${c.prenom ?? ""} ${c.nom}`.trim()}</span><span className="text-xs text-platelio-muted">{c.telephone}</span>
                  </button></li>)}
                </ul>}
              </div>}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date et heure"><input className={inputStyle} type="datetime-local" required min={toLocalISO(new Date())} value={values.dateHeure} onChange={set("dateHeure")} /></Field>
          <Field label="Personnes"><input className={inputStyle} type="number" min="1" max="50" required value={values.personnes} onChange={set("personnes")} /></Field>
        </div>
        <Field label="Table">
          <select className={inputStyle} value={values.tableId} onChange={set("tableId")} disabled={!values.dateHeure}>
            <option value="">{values.dateHeure ? "À attribuer plus tard" : "Choisissez d'abord la date"}</option>
            {available.map((t) => <option key={t.id} value={t.id}>Table {t.numero} · {t.capacite} places{t.localisation ? ` · ${t.localisation}` : ""}</option>)}
          </select>
        </Field>
        <Field label="Notes"><textarea className={inputStyle} rows={2} maxLength={500} placeholder="Anniversaire, chaise bébé, allergie…" value={values.notes} onChange={set("notes")} /></Field>
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button type="button" className={secondaryButton} disabled={busy} onClick={onClose}>Annuler</button>
          <button type="submit" className={primaryButton} disabled={busy}>{busy ? "Création…" : "Créer la réservation"}</button>
        </div>
      </form>
    </SalleModal>
  );
}
