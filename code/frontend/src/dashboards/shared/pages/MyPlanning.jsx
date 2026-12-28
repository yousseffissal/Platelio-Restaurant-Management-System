// Présente le planning du collaborateur connecté.
import { useCallback, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { getMyPlanning } from "../../admin/api/adminApi";
import useRequest from "../../admin/hooks/useRequest";
import { PageHeading, Panel, Loading, ErrorNotice } from "../../admin/components/AdminUI";
import { localDate, formatTime } from "../../admin/utils";
import { secondaryButton } from "../../admin/styles";
import { ExportButton } from "../DataExplorer";

const monthStart = date => new Date(date.getFullYear(), date.getMonth(), 1);
const isOff = item => /^(off|repos|cong[eé]|jour\s+off|jour\s+de\s+repos)(\b|$)/i.test(item.poste?.trim() || "");
const label = date => new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(date);
const days = ["Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam.", "Dim."];

export default function MyPlanning() {
  const [month, setMonth] = useState(() => monthStart(new Date()));
  const first = localDate(month);
  const last = localDate(new Date(month.getFullYear(), month.getMonth() + 1, 0));
  const loader = useCallback(signal => getMyPlanning({ debut: first, fin: last }, signal), [first, last]);
  const request = useRequest(loader);
  const rows = request.data || [];
  const offset = (month.getDay() + 6) % 7;
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Math.ceil((offset + length) / 7) * 7;
  const today = localDate(new Date());
  const columns = [{ label: "Date", key: "date" }, { label: "Poste", key: "poste" },
    { label: "Début", value: row => isOff(row) ? "" : formatTime(row.heureDebut) },
    { label: "Fin", value: row => isOff(row) ? "" : formatTime(row.heureFin) }];
  return <div className="space-y-5">
    <PageHeading title="Mon planning">
      <ExportButton rows={rows} columns={columns} name={"planning-" + first} />
      <button type="button" className={secondaryButton} onClick={request.refresh}><RefreshCw size={17} /> Actualiser</button>
    </PageHeading>
    <Panel>
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b border-platelio-border p-4 sm:p-5"
      >
        <div className="flex items-center gap-2">
          <CalendarDays size={21} className="text-platelio-primary" />
          <h2 className="text-lg font-bold capitalize">
            {label(month)}
          </h2>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Mois précédent"
            className={secondaryButton + " !px-3"}
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth()-1, 1))}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            className={secondaryButton}
            onClick={() => setMonth(monthStart(new Date()))}
          >Aujourd’hui</button>
          <button
            type="button"
            aria-label="Mois suivant"
            className={secondaryButton + " !px-3"}
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth()+1, 1))}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-4 px-5 py-3 text-xs font-medium text-platelio-muted">
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-emerald-200" /> Service</span>
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-violet-200" /> Repos / OFF</span>
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded border border-platelio-border bg-white" /> Non planifié</span>
      </div>
      {request.loading ? <Loading/> : request.error ? <div className="p-4">
        <ErrorNotice message={request.error} retry={request.refresh} />
      </div> :
        <div className="overflow-x-auto px-3 pb-4 sm:px-5">
          <div className="grid min-w-[720px] grid-cols-7 gap-1.5">
            {days.map(day => <div key={day} className="p-2 text-center text-xs font-bold text-platelio-muted">
              {day}
            </div>)}
            {Array.from({ length: cells }, (_, index) => {
              const day = index - offset + 1;
              if (day < 1 || day > length) return <div key={index} className="min-h-[115px] rounded-xl bg-platelio-subtle/50" />;
              const date = localDate(new Date(month.getFullYear(), month.getMonth(), day));
              const assignments = rows.filter(item => item.date === date);
              const work = assignments.some(item => !isOff(item));
              const off = assignments.some(isOff);
              return <div
                key={date}
                className={`min-h-[115px] rounded-xl border p-2 ${date === today ? "ring-2 ring-platelio-accent" : ""} ${work ? "border-emerald-200 bg-emerald-50/50" : off ? "border-violet-200 bg-violet-50" : "border-platelio-border bg-white"}`}
              >
                <p className="mb-1 text-sm font-bold">{day}</p>
                {assignments.map(item => <div
                  key={item.id}
                  className={`mb-1 rounded-lg px-2 py-1.5 text-xs ${isOff(item) ? "bg-violet-100 text-violet-800" : "bg-emerald-100 text-emerald-900"}`}
                >
                  <strong className="block break-words">
                    {isOff(item) ? "Repos" : item.poste}
                  </strong>
                  {!isOff(item) && <span className="block tabular-nums">{formatTime(item.heureDebut)}–{formatTime(item.heureFin)}</span>}
                </div>)}
              </div>;
            })}
          </div>
          {!rows.length && <p className="py-4 text-center text-sm text-platelio-muted">Aucune affectation ce mois-ci.</p>}
        </div>}
    </Panel>
  </div>;
}
