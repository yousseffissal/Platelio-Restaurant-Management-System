import { useCallback, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import { getPlanning } from "../api/adminApi";
import useRequest from "../hooks/useRequest";
import { currentWeek, employeeName, roleLabel, formatTime } from "../utils";
import { Panel, ErrorNotice, Loading } from "./AdminUI";
import { secondaryButton } from "../styles";

function shift(date, days) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
const dayFormat = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "short",
  timeZone: "UTC"
});
const hourLabel = h => String(h).padStart(2, "0") + ":00";
const minutes = value => {
  const [h, m] = String(value || "00:00").split(":").map(Number);
  return h * 60 + m;
};
const isOff = a => /^(OFF|REPOS|CONGÉ|CONGE)(\b|$)/i.test(a.poste?.trim() || "");
const roleColors = {
  RESPONSABLE: "border-violet-200 bg-violet-50 text-violet-900",
  SERVEUR: "border-sky-200 bg-sky-50 text-sky-900",
  CUISINIER: "border-orange-200 bg-orange-50 text-orange-900",
  CAISSIER: "border-emerald-200 bg-emerald-50 text-emerald-900",
  LIVREUR: "border-amber-200 bg-amber-50 text-amber-900",
};

export default function WeekCalendar({ employees, onEdit, version }) {
  const [start, setStart] = useState(() => currentWeek().debut);
  const load = useCallback(signal => {
    void version;
    return getPlanning({ debut: start, fin: shift(start, 6) }, signal);
  }, [start, version]);
  const req = useRequest(load);
  const days = Array.from({ length: 7 }, (_, i) => shift(start, i));
  const byId = useMemo(() => new Map((employees || []).map(e => [String(e.id), e])), [employees]);
  const shifts = useMemo(() => (req.data || []).slice().sort((a,b) =>
    minutes(a.heureDebut) - minutes(b.heureDebut) || String(a.employeId).localeCompare(String(b.employeId))), [req.data]);
  const firstHour = Math.min(8, ...shifts.filter(a => !isOff(a)).map(a => Math.floor(minutes(a.heureDebut) / 60)));
  const hours = Array.from({length: 24 - firstHour}, (_, i) => firstHour + i);
  const grouped = new Map(days.map(d => [d, shifts.filter(a => a.date === d)]));
  const today = new Date().toISOString().slice(0, 10);

  function shiftCard(a, off = false) {
    const person = byId.get(String(a.employeId));
    const name = person ? employeeName(person) : "Employé #" + a.employeId;
    const role = roleLabel(person?.role || a.role);
    const time = formatTime(a.heureDebut) + " – " + formatTime(a.heureFin);
    return <button
      key={a.id}
      type="button"
      onClick={() => onEdit(a)}
      title={name + " · " + role + " · " + a.poste + " · " + time}
      className={`block w-full rounded-lg border px-2 py-2 text-left text-xs leading-snug transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-platelio-primary ${off ? "border-stone-200 bg-stone-100 text-stone-700" : roleColors[person?.role || a.role] || "border-platelio-border bg-platelio-subtle"}`}
    >
      <span className="block break-words font-bold">{name}</span>
      <span className="block break-words">{role} · {a.poste}</span>
      {!off && <span className="mt-1 flex items-center gap-1 font-semibold tabular-nums"><Clock3 size={12} /> {time}</span>}
    </button>;
  }

  return <Panel title="Calendrier hebdomadaire">
    <div className="flex flex-wrap items-center gap-2 p-4">
      <button
        type="button"
        className={secondaryButton}
        aria-label="Semaine précédente"
        onClick={() => setStart(s => shift(s,-7))}
      >
        <ChevronLeft size={18} />
      </button>
      <span className="inline-flex items-center gap-2 font-bold"><CalendarDays size={18} /> {start} – {days[6]}</span>
      <button
        type="button"
        className={secondaryButton}
        aria-label="Semaine suivante"
        onClick={() => setStart(s => shift(s,7))}
      >
        <ChevronRight size={18} />
      </button>
      <button type="button" className={secondaryButton} onClick={() => setStart(currentWeek().debut)}>Cette semaine</button>
    </div>
    <div className="flex flex-wrap gap-2 px-4 pb-4 text-xs">
      {Object.entries(roleColors).map(([role,color]) => <span key={role} className={`rounded-full border px-2.5 py-1 font-semibold ${color}`}>
        {roleLabel(role)}
      </span>)}
      <span className="rounded-full border border-stone-200 bg-stone-100 px-2.5 py-1 font-semibold">Repos</span>
    </div>
    <ErrorNotice message={req.error} />
    {req.loading ? <Loading/> : <div
      className="max-h-[760px] max-w-full overflow-auto border-t border-platelio-border"
      tabIndex={0}
      aria-label="Calendrier : jours et heures de travail"
    >
      <table
        style={{width: 160 + 168 * hours.length}}
        className="table-fixed border-separate border-spacing-0 text-left text-sm"
      >
        <colgroup>
          <col style={{width:160}} />
          {hours.map(h => <col key={h} style={{width:168}} />)}
        </colgroup>
        <thead className="sticky top-0 z-20">
          <tr>
            <th
              scope="col"
              className="sticky left-0 z-10 border-b border-r border-platelio-border bg-platelio-subtle p-3"
            >Jour / repos</th>
            {hours.map(h => <th
              scope="col"
              key={h}
              className="border-b border-r border-platelio-border bg-platelio-subtle p-3 text-center tabular-nums"
            >{hourLabel(h)} – {hourLabel(h+1)}</th>)}
          </tr>
        </thead>
        <tbody>
          {days.map(d => {
          const assignments = grouped.get(d);
          return <tr key={d}>
            <th
              scope="row"
              className={`sticky left-0 z-10 border-b border-r border-platelio-border p-2 align-top ${d === today ? "bg-orange-50" : "bg-white"}`}
            >
              <div className="h-40 overflow-y-auto">
                <div className="mb-2 capitalize font-bold">
                  {dayFormat.format(new Date(d + "T12:00:00Z"))}
                </div>
                <div className="space-y-1">{assignments.filter(isOff).map(a => shiftCard(a,true))}</div>
              </div>
            </th>
            {hours.map(h => {
              const active = assignments.filter(a => !isOff(a) && minutes(a.heureDebut) < (h+1)*60 && minutes(a.heureFin) > h*60);
              return <td key={h} className="border-b border-r border-platelio-border bg-white p-1.5 align-top">
                <div className="h-40 space-y-1.5 overflow-y-auto">{active.map(a => shiftCard(a))}</div>
              </td>;
            })}
          </tr>;
        })}
        </tbody>
      </table>
    </div>}
  </Panel>;
}
