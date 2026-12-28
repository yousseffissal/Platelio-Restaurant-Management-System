import { useEffect, useRef, useState } from "react";
import { Search, UserPlus, UserRound, X } from "lucide-react";
import { createReservation, getReservableTables, getTableSlots, getTarif, searchClients } from "../api/salleApi";
import { ErrorNotice, Field } from "./AdminUI";
import { SalleModal } from "./SalleUI";
import { addTwoHours, todayISO } from "../salleUtils";
import { errorMessage } from "../utils";
import { inputStyle, primaryButton, secondaryButton } from "../styles";

const EMPTY_CLIENT = { prenom: "", nom: "", telephone: "", email: "" };

export default function ReservationForm({ onClose, onSaved }) {
  const [values, setValues] = useState({
    date: todayISO(),
    slot: "",
    personnes: 0,
    tableId: "",
    notes: ""
  });
  const [clientMode, setClientMode] = useState("existing");
  const [client, setClient] = useState(null);
  const [newClient, setNewClient] = useState(EMPTY_CLIENT);
  const [query, setQuery] = useState("");
  const [searchResult, setSearchResult] = useState({ query: "", items: [] });
  const trimmedQuery = query.trim();
  const hasSearched = trimmedQuery.length >= 2 && searchResult.query === trimmedQuery;
  const results = hasSearched ? searchResult.items : [];
  const [tableResult, setTableResult] = useState(null);
  const [slotResult,setSlotResult] = useState(null);
  const [tarif,setTarif] = useState(null);
  const lock = useRef(false);
  const tableKey = String(values.personnes);
  const available = tableResult?.key === tableKey ? tableResult.items : [];
  const table = available.find(t=>String(t.id)===values.tableId);
  const slotKey = [values.date,values.tableId,values.personnes].join("|");
  const slots = slotResult?.key === slotKey ? slotResult.items : [];
  const fee = table && tarif !== null ? Number((Number(values.personnes)*Number(tarif)+Number(table.supplementReservation||0)).toFixed(2)) : null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (e) => {
    const value = e.target.value;
    setValues((v) => ({
      ...v,
      [key]: value,
      ...(key === "personnes" ? { tableId: "", slot: "" } : ["date","tableId"].includes(key) ? { slot: "" } : {})
    }));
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
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [clientMode, trimmedQuery]);

  useEffect(() => {
    let cancelled = false;
    getTarif().then(t=>!cancelled&&setTarif(t.prix)).catch(e=>!cancelled&&setError(errorMessage(e)));
    return ()=>{cancelled=true;};
  }, []);
  useEffect(() => {
    let cancelled = false;
    getReservableTables(Number(values.personnes)||0)
      .then(items=>!cancelled&&setTableResult({key:tableKey,items}))
      .catch(e=>!cancelled&&setError(errorMessage(e)));
    return ()=>{cancelled=true;};
  }, [tableKey,values.personnes]);
  useEffect(() => {
    if(!values.tableId||!values.date)return;
    let cancelled=false;
    getTableSlots(values.tableId,values.date,Number(values.personnes)||0)
      .then(items=>!cancelled&&setSlotResult({key:slotKey,items}))
      .catch(e=>!cancelled&&setError(errorMessage(e)));
    return ()=>{cancelled=true;};
  }, [slotKey,values.tableId,values.date,values.personnes]);

  async function submit(e) {
    e.preventDefault();
    if (lock.current) return;
    if (!table || !slots.includes(values.slot) || fee===null || Number(values.personnes)<1) {
      setError("Sélectionnez le nombre de personnes, une table et un créneau disponible.");
      return;
    }

    let clientPayload;
    if (clientMode === "existing") {
      if (!client) {
        setError("Sélectionnez un client existant ou passez à l'onglet Nouveau client.");
        return;
      }
      clientPayload = { clientId: client.id, nouveauClient: null };
    } else {
      if (!newClient.prenom.trim() || !newClient.nom.trim() || !newClient.telephone.trim()) {
        setError("Renseignez le prénom, le nom et le téléphone du client.");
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

    lock.current=true;
    setBusy(true);
    setError("");
    try {
      onSaved(await createReservation({
        ...clientPayload,
        tableId: values.tableId ? Number(values.tableId) : null,
        dateHeure: values.date+"T"+values.slot,
        fraisAttendus: fee,
        nombrePersonnes: Number(values.personnes),
        notes: values.notes.trim() || null,
      }));
    } catch (err) {
      setError(errorMessage(err));
      setValues(v=>({...v,tableId:"",slot:""}));
      getTarif().then(t=>setTarif(t.prix)).catch(()=>{});
    } finally {
      lock.current=false;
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
            <button
              type="button"
              className={tabClass(clientMode === "existing")}
              onClick={() => switchMode("existing")}
            >
              <Search size={14} /> Client existant
            </button>
            <button
              type="button"
              className={tabClass(clientMode === "new")}
              onClick={() => switchMode("new")}
            >
              <UserPlus size={14} /> Nouveau client
            </button>
          </div>
          {clientMode === "existing" ? (
            client ? (
              <div
                className="flex items-center justify-between rounded-xl border border-platelio-panel bg-platelio-background/60 px-3 py-2.5 text-sm"
              >
                <span className="flex min-w-0 flex-wrap items-center gap-2 font-semibold">
                  <UserRound size={17} className="text-platelio-primary" />
                  {`${client.prenom ?? ""} ${client.nom}`.trim()}
                  {client.telephone && <span className="font-normal text-platelio-muted">
                    {client.telephone}
                  </span>}
                </span>
                <button
                  type="button"
                  aria-label="Changer de client"
                  onClick={() => setClient(null)}
                  className="rounded-md p-1 text-platelio-muted hover:bg-white"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="relative">
                  <Search
                    size={17}
                    className="pointer-events-none absolute left-3 top-3.5 text-platelio-muted-light"
                  />
                  <input
                    className={`${inputStyle} pl-9`}
                    placeholder="Nom ou téléphone du client…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    maxLength={80}
                  />
                  {results.length > 0 && (
                    <ul
                      className="absolute z-10 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-platelio-panel bg-white shadow-lg"
                    >
                      {results.map((c) => (
                        <li key={c.id}>
                          <button
                            type="button"
                            className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-platelio-background"
                            onClick={() => {
                              setClient(c);
                              setSearchResult({ query: "", items: [] });
                              setQuery("");
                            }}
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
                  <div
                    className="flex flex-wrap items-center justify-center gap-2 px-3 py-3 text-center text-xs text-platelio-muted"
                  >
                    <span>Aucun client trouvé pour « {trimmedQuery} ».</span>
                    <button
                      type="button"
                      className="font-semibold text-platelio-primary hover:underline"
                      onClick={switchToNewFromQuery}
                    >
                      Créer ce client
                    </button>
                  </div>
                )}
              </div>
            )
          ) : (
            <div
              className="grid gap-3 rounded-xl border border-platelio-panel bg-platelio-background/40 p-3 sm:grid-cols-2"
            >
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
          <Field label="Date">
            <input
              className={inputStyle}
              type="date"
              required
              min={todayISO()}
              value={values.date}
              onChange={set("date")}
            />
          </Field>
          <Field label="Personnes">
            <input
              className={inputStyle}
              type="number"
              min="0"
              max="50"
              required
              value={values.personnes}
              onChange={set("personnes")}
            />
          </Field>
        </div>
        <Field label="Table avec réservation">
          <div className="grid gap-2 sm:grid-cols-2">
            {available.map(t=><button
              key={t.id}
              type="button"
              onClick={()=>setValues(v=>({
              ...v,
              tableId:String(t.id),
              slot:""
            }))}
              className={`rounded-xl border p-3 text-left text-sm ${table?.id===t.id?"border-platelio-primary bg-platelio-background":"border-platelio-border"}`}
            >
              <strong>Table {t.numero} · {t.capacite} places</strong>
              <p>{t.localisation||"Salle"} · +{t.supplementReservation||0} MAD</p>
            </button>)}
          </div>
          {tableResult?.key!==tableKey?"Chargement…":!available.length?"Aucune table adaptée.":null}
        </Field>
        {table&&<Field label="Créneaux disponibles (2 heures)">
          <div className="flex flex-wrap gap-2">
            {slots.map(slot=><button
            key={slot}
            type="button"
            onClick={()=>setValues(v=>({...v,slot}))}
            className={slot===values.slot?primaryButton:secondaryButton}
          >{slot} – {addTwoHours(values.date+"T"+slot).slice(11)}</button>)}
          </div>
          {slotResult?.key!==slotKey?"Chargement…":!slots.length?"Aucun créneau disponible.":null}
        </Field>}
        {fee!==null&&Number(values.personnes)>0&&<div className="rounded-xl bg-platelio-background p-3 text-sm">
          <p>{values.personnes} × {tarif} MAD + {table.supplementReservation||0} MAD</p>
          <strong>Frais à régler avec l’addition : {fee.toFixed(2)} MAD</strong>
        </div>}
        <Field label="Notes">
          <textarea
            className={inputStyle}
            rows={2}
            maxLength={500}
            placeholder="Anniversaire, chaise bébé, allergie…"
            value={values.notes}
            onChange={set("notes")}
          />
        </Field>
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button type="button" className={secondaryButton} disabled={busy} onClick={onClose}>Annuler</button>
          <button
            type="submit"
            className={primaryButton}
            disabled={busy||!table||!slots.includes(values.slot)||fee===null||Number(values.personnes)<1}
          >
            {busy ? "Création…" : "Créer la réservation"}
          </button>
        </div>
      </form>
    </SalleModal>
  );
}
