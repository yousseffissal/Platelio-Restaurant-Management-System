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
  const [results, setResults] = useState([]);
  const [available, setAvailable] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); return; }
    const timer = setTimeout(() => searchClients(query.trim()).then(setResults).catch(() => setResults([])), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!values.dateHeure || Number(values.personnes) < 1) { setAvailable([]); return; }
    let cancelled = false;
    getAvailableTables(values.dateHeure, addTwoHours(values.dateHeure), Number(values.personnes))
      .then((list) => {
        if (cancelled) return;
        setAvailable(list);
        setValues((v) => (list.some((t) => String(t.id) === v.tableId) ? v : { ...v, tableId: "" }));
      })
      .catch(() => !cancelled && setAvailable([]));
    return () => { cancelled = true; };
  }, [values.dateHeure, values.personnes]);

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
    <SalleModal title="Nouvelle réservation" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorNotice message={error} />
        <Field label="Client">
          {client
            ? <div className="flex items-center justify-between rounded-xl border border-[#ecdeda] bg-platelio-background/60 px-3 py-2.5 text-sm">
                <span className="flex items-center gap-2 font-semibold"><UserRound size={17} className="text-platelio-primary" />{`${client.prenom ?? ""} ${client.nom}`.trim()}{client.telephone && <span className="font-normal text-[#78646d]">{client.telephone}</span>}</span>
                <button type="button" aria-label="Changer de client" onClick={() => setClient(null)} className="rounded-md p-1 text-[#78646d] hover:bg-white"><X size={16} /></button>
              </div>
            : <div className="relative">
                <Search size={17} className="pointer-events-none absolute left-3 top-3.5 text-[#9e8c91]" />
                <input className={`${inputStyle} pl-9`} placeholder="Nom ou téléphone du client…" value={query} onChange={(e) => setQuery(e.target.value)} maxLength={80} />
                {results.length > 0 && <ul className="absolute z-10 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-[#ecdeda] bg-white shadow-lg">
                  {results.map((c) => <li key={c.id}><button type="button" className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-platelio-background"
                    onClick={() => { setClient(c); setResults([]); setQuery(""); }}>
                    <span className="font-medium">{`${c.prenom ?? ""} ${c.nom}`.trim()}</span><span className="text-xs text-[#78646d]">{c.telephone}</span>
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
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={secondaryButton} onClick={onClose}>Annuler</button>
          <button type="submit" className={primaryButton} disabled={busy}>{busy ? "Création…" : "Créer la réservation"}</button>
        </div>
      </form>
    </SalleModal>
  );
}
