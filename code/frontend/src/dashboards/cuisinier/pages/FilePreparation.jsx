// Présente les lignes à préparer selon les filtres et leur état.
import { TextSearch } from "../../shared/DataExplorer";
import { matchesSearch } from "../../shared/dataTools";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, ChefHat, Clock, Flame, RefreshCw } from "lucide-react";
import { finishLigne, getFile, getPostes, startLigne } from "../api/cuisineApi";
import usePolling from "../hooks/usePolling";
import useNow from "../hooks/useNow";
import { CountCard, Segmented } from "../components/CuisineUI";
import IncidentDialog from "../components/IncidentDialog";
import LigneCard from "../components/LigneCard";
import PrelevementsDialog from "../components/PrelevementsDialog";
import { Empty, ErrorNotice, Field, Loading, PageHeading, Panel, SuccessNotice, errorMessage, inputStyle, secondaryButton, useRequest } from "../components/shared";
import { MODE_LABEL, isLate } from "../cuisineUtils";

const EMPTY_LINES = [];
const ACTIVES = ["EN_ATTENTE", "EN_PREPARATION"];
const byAge = (a, b) => (a.commandeAt ?? "").localeCompare(b.commandeAt ?? "") || a.id - b.id;

export default function FilePreparation() {
  const file = usePolling(getFile, 5000);
  const postesRequest = useRequest(getPostes);
  const now = useNow(30000);
  const [query,setQuery] = useState("");
  const [view, setView] = useState("commande");
  const [mode,setMode]=useState("");
  const [poste, setPoste] = useState("");
  const [categorie, setCategorie] = useState("");
  const [statut, setStatut] = useState("ACTIVES");
  const [report, setReport] = useState(null);
  const [lotsPlat,setLotsPlat]=useState(null);
  const [busyId, setBusyId] = useState(null);
  const [mutationError, setMutationError] = useState("");
  const [success, setSuccess] = useState("");

  const lines = file.data ?? EMPTY_LINES;
  const postes = useMemo(() => [...new Set([...(postesRequest.data ?? []), ...lines.map((l) => l.poste)])].sort((a, b) => a.localeCompare(b, "fr")), [postesRequest.data, lines]);
  const categories = useMemo(() => [...new Set(lines.map((l) => l.categorie))].sort((a, b) => a.localeCompare(b, "fr")), [lines]);
  const count = (s) => lines.filter((l) => l.statut === s).length;

  const filtered = useMemo(() => lines.filter((l) =>
    matchesSearch([
      l.produit,
      l.commandeNumero,
      l.commandeId,
      l.poste,
      l.categorie,
      l.instructions,
      l.table,
      MODE_LABEL[l.mode]
    ],query) && (!mode || l.mode===mode) && (!poste || l.poste === poste) && (!categorie || l.categorie === categorie) &&
    (statut === "ACTIVES" ? ACTIVES.includes(l.statut) : statut === "TOUTES" || l.statut === statut)
  ).sort(byAge), [lines, poste, categorie, statut, query,mode]);

  const progress = useMemo(() => {
    const result = {};
    for (const l of lines) {
      const p = (result[l.commandeId] ??= { pretes: 0, total: 0 });
      p.total += 1;
      if (l.statut === "PRETE") p.pretes += 1;
    }
    return result;
  }, [lines]);

  const groups = useMemo(() => {
    const map = new Map();
    for (const l of filtered) {
      const key = view === "poste" ? l.poste : l.commandeId;
      if (!map.has(key)) map.set(key, {
        key,
        title: view === "poste" ? l.poste : `Commande ${l.commandeNumero}`,
        first: l,
        lignes: []
      });
      map.get(key).lignes.push(l);
    }
    const list = [...map.values()];
    return list;
  }, [filtered, view]);

  async function act(ligne, action, done) {
    if (busyId) return;
    setBusyId(ligne.id);
    setMutationError("");
    try {
      await action(ligne.id);
      if(action===startLigne)setLotsPlat(ligne);
      setSuccess(done);
      await file.refresh();
    } catch (err) {
      setMutationError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }
  const start = (l) => act(l, startLigne, `« ${l.produit} » est en préparation.`);
  const finish = (l) => act(l, finishLigne, `« ${l.produit} » est prête.`);
  function reported(message) {
    setReport(null);
    setSuccess(message);
  }

  return (
    <div className="space-y-5">
      <PageHeading
        title="File de préparation"
        description="Plats à préparer par poste ou par commande. Actualisation automatique toutes les 5 secondes."
      >
        <Link to="incidents" className={secondaryButton}><AlertTriangle size={18} /> Incidents</Link>
      </PageHeading>
      <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
      <ErrorNotice message={mutationError} />
      {file.data && <ErrorNotice message={file.error} retry={file.refresh} />}
      {file.data && <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        <CountCard
          label="À préparer"
          value={count("EN_ATTENTE")}
          icon={Clock}
          tone="bg-amber-50 text-amber-700"
        />
        <CountCard
          label="En préparation"
          value={count("EN_PREPARATION")}
          icon={Flame}
          tone="bg-sky-50 text-sky-700"
        />
        <CountCard
          label="Prêtes"
          value={count("PRETE")}
          icon={CheckCircle2}
          tone="bg-emerald-50 text-emerald-700"
        />
        <CountCard
          label="En retard"
          value={lines.filter((l) => isLate(l, now)).length}
          icon={AlertTriangle}
          tone="bg-red-50 text-red-700"
        />
      </div>}
      <Panel>
        <div className="border-b border-platelio-border p-4">
          <TextSearch value={query} onChange={setQuery} placeholder="Plat, commande, poste, table…" />
        </div>
        <div
          className="grid items-end gap-3 border-b border-platelio-border p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3"
        >
          <Field label="Affichage">
            <Segmented
              label="Affichage"
              value={view}
              onChange={setView}
              options={[{ value: "poste", label: "Par poste" }, { value: "commande", label: "Par commande" }]}
            />
          </Field>
          <Field label="Poste">
            <select className={inputStyle} value={poste} onChange={(e) => setPoste(e.target.value)}>
              <option value="">Tous les postes</option>
              {postes.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </Field>
          <Field label="Catégorie">
            <select
              className={inputStyle}
              value={categorie}
              onChange={(e) => setCategorie(e.target.value)}
            >
              <option value="">Toutes les catégories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Mode de commande">
            <select className={inputStyle} value={mode} onChange={e=>setMode(e.target.value)}>
              <option value="">Tous les modes</option>
              {Object.entries(MODE_LABEL).map(([v,l])=><option key={v} value={v}>
            {l}
          </option>)}
            </select>
          </Field>
          <Field label="Avancement">
            <select className={inputStyle} value={statut} onChange={(e) => setStatut(e.target.value)}>
              <option value="ACTIVES">À faire et en cours</option>
              <option value="EN_ATTENTE">À préparer</option>
              <option value="EN_PREPARATION">En préparation</option>
              <option value="PRETE">Prêtes</option>
              <option value="TOUTES">Toutes</option>
            </select>
          </Field>
          <button type="button" className={secondaryButton} onClick={file.refresh}><RefreshCw size={17} /> Actualiser</button>
        </div>
        {file.loading ? <Loading /> : !file.data ? <div className="p-5">
          <ErrorNotice state contained message={file.error} retry={file.refresh} />
        </div> : !groups.length
          ? <Empty
            icon={ChefHat}
            title="Aucun plat à préparer"
            description="Aucun plat ne correspond à ces filtres pour le moment."
          />
          : <div className="grid gap-4 p-4 sm:p-5">
            {groups.map((g) => {
                const p = progress[g.first.commandeId];
                return (
                  <section
                    key={g.key}
                    className="rounded-[20px] border border-platelio-panel bg-platelio-subtle p-3 sm:p-4"
                  >
                    <header className="mb-3 px-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h2 className="text-base font-bold">{g.title}</h2>
                        <span className="text-xs font-medium text-platelio-muted">{g.lignes.length} plat(s)</span>
                      </div>
                      {view === "commande" && <>
                        <p className="mt-0.5 text-xs text-platelio-muted">
                          {g.first.table != null && `Table ${g.first.table} · `}
                          {g.first.mode ? MODE_LABEL[g.first.mode] ?? g.first.mode : ""}
                        </p>
                        <div className="mt-2 flex items-center gap-3">
                          <div className="h-1.5 flex-1 rounded-full bg-platelio-border">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${(p.pretes / p.total) * 100}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold tabular-nums text-platelio-muted">{p.pretes}/{p.total} prêts</span>
                        </div>
                      </>}
                    </header>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                      {g.lignes.map((l) => <LigneCard
                        key={l.id}
                        ligne={l}
                        busy={busyId === l.id}
                        onStart={start}
                        onFinish={finish}
                        onLots={setLotsPlat}
                        onReport={(ligne, type) => setReport({ ligne, type })}
                      />)}
                    </div>
                  </section>
                );
              })}
          </div>}
        {file.updatedAt && <div className="border-t border-platelio-border px-5 py-3 text-xs text-platelio-muted">Mis à jour à {file.updatedAt.toLocaleTimeString("fr-FR")} · {filtered.length} plat(s) affiché(s) sur {lines.length}</div>}
      </Panel>
      {lotsPlat&&<PrelevementsDialog ligne={lotsPlat} onClose={()=>setLotsPlat(null)} />}
      {report && <IncidentDialog
        ligne={report.ligne}
        initialType={report.type}
        onClose={() => setReport(null)}
        onSaved={reported}
      />}
    </div>
  );
}
