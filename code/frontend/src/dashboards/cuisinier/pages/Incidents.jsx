import DataExplorer from "../../shared/DataExplorer";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, ChefHat, Flag, Plus, RefreshCw, ShieldAlert } from "lucide-react";
import { getIncidents } from "../api/cuisineApi";
import usePolling from "../hooks/usePolling";
import { CountCard, StatusPill } from "../components/CuisineUI";
import IncidentDialog from "../components/IncidentDialog";
import { Empty, ErrorNotice, Field, Loading, PageHeading, Panel, SuccessNotice, inputStyle, primaryButton, secondaryButton, tableCell, tableHead } from "../components/shared";
import { INCIDENT_TYPES, RESOLUTION, formatDateTime } from "../cuisineUtils";

const EMPTY_INCIDENTS = [];

export default function Incidents() {
  const { data, error, loading, refresh } = usePolling(getIncidents, 15000);
  const [statut, setStatut] = useState("OUVERTS");
  const [type, setType] = useState("");
  const [form, setForm] = useState(false);
  const [success, setSuccess] = useState("");
  const all = data ?? EMPTY_INCIDENTS;
  const rows = useMemo(() => all.filter((i) =>
    (statut === "TOUS" || (statut === "OUVERTS" ? !i.resolu : i.resolu)) && (!type || i.type === type)
  ).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")), [all, statut, type]);
  const open = all.filter((i) => !i.resolu);

  function saved(message) {
    setForm(false);
    setSuccess(message);
    refresh();
  }

  return (
    <div className="space-y-5">
      <PageHeading
        title="Incidents de cuisine"
        description="Retards, ruptures d'ingrédients, pannes. La clôture d'un incident est faite par le responsable."
      >
        <div className="flex flex-wrap gap-2">
          <Link to=".." relative="path" className={secondaryButton}><ChefHat size={18} /> File de préparation</Link>
          <button type="button" className={primaryButton} onClick={() => setForm(true)}><Plus size={19} /> Signaler un incident</button>
        </div>
      </PageHeading>
      <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
      {data && <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        <CountCard
          label="Ouverts"
          value={open.length}
          icon={ShieldAlert}
          tone="bg-red-50 text-red-700"
        />
        <CountCard
          label="Retards ouverts"
          value={open.filter((i) => i.type === "RETARD").length}
          icon={Flag}
          tone="bg-amber-50 text-amber-700"
        />
        <CountCard
          label="Ruptures ouvertes"
          value={open.filter((i) => i.type === "INGREDIENT_MANQUANT").length}
          icon={AlertTriangle}
          tone="bg-orange-50 text-orange-700"
        />
        <CountCard
          label="Résolus"
          value={all.length - open.length}
          icon={CheckCircle2}
          tone="bg-emerald-50 text-emerald-700"
        />
      </div>}
      <Panel>
        <div
          className="grid items-end gap-3 border-b border-platelio-border p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[1fr_1fr_auto]"
        >
          <Field label="Statut">
            <select className={inputStyle} value={statut} onChange={(e) => setStatut(e.target.value)}>
              <option value="OUVERTS">Ouverts</option>
              <option value="RESOLUS">Résolus</option>
              <option value="TOUS">Tous</option>
            </select>
          </Field>
          <Field label="Type">
            <select className={inputStyle} value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">Tous les types</option>
              {Object.entries(INCIDENT_TYPES).map(([value, item]) => <option key={value} value={value}>
                {item.label}
              </option>)}
            </select>
          </Field>
          <button type="button" className={secondaryButton} onClick={refresh}><RefreshCw size={17} /> Actualiser</button>
        </div>
        {loading ? <Loading /> : !data ? <div className="p-5">
          <ErrorNotice message={error} retry={refresh} />
        </div> : <>
          {data && <ErrorNotice message={error} retry={refresh} />}
          {!rows.length
            ? <Empty
              icon={ShieldAlert}
              title="Aucun incident"
              description="Aucun incident ne correspond à ces filtres."
            />
            : <DataExplorer
              rows={rows}
              key={statut+type}
              placeholder="Description, commande, date, type…"
              searchValue={i=>[
              i.description,
              i.commandeId,
              i.date,
              formatDateTime(i.date),
              INCIDENT_TYPES[i.type]?.label,
              i.resolu?"Résolu":"Ouvert"
            ]}
            >
              {visible => <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left">
                <thead className="bg-platelio-subtle">
                  <tr>
                    <th scope="col" className={tableHead}>Date</th>
                    <th scope="col" className={tableHead}>Type</th>
                    <th scope="col" className={tableHead}>Description</th>
                    <th scope="col" className={tableHead}>Commande</th>
                    <th scope="col" className={tableHead}>Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-platelio-border">
                  {visible.map((i) => <tr key={i.id} className="hover:bg-platelio-background/70">
                      <td className={`${tableCell} whitespace-nowrap`}>{formatDateTime(i.date)}</td>
                      <td className={tableCell}><StatusPill status={i.type} map={INCIDENT_TYPES} /></td>
                      <td className={`${tableCell} max-w-[360px]`}>{i.description}</td>
                      <td className={tableCell}>{i.commandeId ? `#${i.commandeId}` : "—"}</td>
                      <td className={tableCell}>
                        <StatusPill status={i.resolu ? "RESOLU" : "OUVERT"} map={RESOLUTION} />
                      </td>
                    </tr>)}
                </tbody>
              </table>
            </div>}
            </DataExplorer>}
          <div className="border-t border-platelio-border px-5 py-4 text-sm text-platelio-muted">{rows.length} sur {all.length} incident(s)</div>
        </>}
      </Panel>
      {form && <IncidentDialog initialType="AUTRE" onClose={() => setForm(false)} onSaved={saved} />}
    </div>
  );
}
