import { AlertTriangle, Check, Clock, Flag, Play, StickyNote, Package } from "lucide-react";
import useNow from "../hooks/useNow";
import { LINE_STATUS, MODE_LABEL, formatDuration, isLate } from "../cuisineUtils";
import { StatusPill } from "./CuisineUI";
import { primaryButton, secondaryButton } from "./shared";

/** Un plat à préparer : son avancement, son minuteur et ses actions. */
export default function LigneCard({ ligne, busy, onStart, onFinish, onReport, onLots }) {
  const now = useNow(1000);
  const late = isLate(ligne, now);
  const done = ligne.statut === "PRETE";
  const preparing = ligne.statut === "EN_PREPARATION";
  const since = preparing ? ligne.debutPreparation : done ? null : ligne.commandeAt;
  let chrono = null;
  if (done && ligne.debutPreparation && ligne.finPreparation) chrono = `Préparée en ${formatDuration(new Date(ligne.finPreparation) - new Date(ligne.debutPreparation))}`;
  else if (since) chrono = `${preparing ? "En préparation depuis" : "En attente depuis"} ${formatDuration(now - new Date(since).getTime())}`;
  const small = `${secondaryButton} px-3 text-xs`;

  return (
    <article
      className={`flex h-[295px] min-w-0 flex-col rounded-2xl border p-3.5 shadow-sm ${late ? "border-red-300 bg-red-50/60" : "border-platelio-panel bg-white"} ${done ? "opacity-70" : ""}`}
    >
      <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="break-words text-base font-bold">{ligne.quantite}× {ligne.produit}</p>
            <p className="mt-0.5 text-xs text-platelio-muted">
            Commande {ligne.commandeNumero}
            {ligne.table != null && ` · Table ${ligne.table}`}
            {ligne.mode && ` · ${MODE_LABEL[ligne.mode] ?? ligne.mode}`}
          </p>
          </div>
          <StatusPill status={ligne.statut} map={LINE_STATUS} />
        </div>
        {ligne.options.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">
        {ligne.options.map((o, i) => <span
          key={i}
          className="rounded-full bg-platelio-cream/70 px-2.5 py-1 text-xs font-medium text-platelio-primary"
        >
          {o}
        </span>)}
      </div>}
        {ligne.instructions && <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
        <StickyNote size={16} className="mt-0.5 shrink-0" /> {ligne.instructions}
      </p>}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {chrono && <span className="flex items-center gap-1.5 font-semibold tabular-nums text-platelio-muted"><Clock size={15} /> {chrono}</span>}
          {late && <span className="flex items-center gap-1.5 font-semibold text-red-700"><AlertTriangle size={15} /> En retard (estimé {ligne.tempsEstimeMin} min)</span>}
        </div>
      </div>
      <div className="mt-2 flex shrink-0 flex-wrap gap-2 border-t border-platelio-border pt-2">
        {ligne.statut === "EN_ATTENTE" && <button
          type="button"
          className={`${primaryButton} px-4 text-sm`}
          disabled={busy}
          onClick={() => onStart(ligne)}
        ><Play size={16} /> Démarrer</button>}
        {(preparing||done) && <button type="button" className={small} onClick={()=>onLots(ligne)}><Package size={15} /> Lots prélevés</button>}
        {preparing && <button
          type="button"
          className={`${primaryButton} px-4 text-sm`}
          disabled={busy}
          onClick={() => onFinish(ligne)}
        ><Check size={16} /> Prête</button>}
        {!done && <button type="button" className={small} onClick={() => onReport(ligne, "RETARD")}><Flag size={15} /> Retard</button>}
        {!done && <button
          type="button"
          className={`${small} text-platelio-primary`}
          onClick={() => onReport(ligne, "INGREDIENT_MANQUANT")}
        ><AlertTriangle size={15} /> Rupture</button>}
      </div>
    </article>
  );
}
