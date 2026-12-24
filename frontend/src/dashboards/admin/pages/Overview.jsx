import { useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, CalendarCheck, CalendarDays, ClipboardList,
  Clock3, LayoutGrid, RefreshCw, UserCheck, UsersRound, UtensilsCrossed,
} from "lucide-react";
import { ADMIN_ROUTES as A } from "../../../routers/router";
import { useAuth } from "../../../context/AuthContext";
import { getAllEmployees, getJournal, getPlanning } from "../api/adminApi";
import useRequest from "../hooks/useRequest";
import { Empty, ErrorNotice, Loading, PageHeading, Panel } from "../components/AdminUI";
import { actionLabel, employeeName, formatDate, formatTime, localDate } from "../utils";
import { panelStyle, primaryButton, secondaryButton } from "../styles";

const heroImage = import.meta.env.BASE_URL + "images/client/home-hero.webp";

const quickLinks = [
  { to: A.PRODUCTS, title: "Catalogue", description: "Produits et disponibilités", icon: UtensilsCrossed, tone: "bg-platelio-accent-soft text-platelio-primary" },
  { to: A.TABLES, title: "Plan de salle", description: "État et capacité des tables", icon: LayoutGrid, tone: "bg-platelio-gold-soft text-amber-800" },
  { to: A.RESERVATIONS, title: "Réservations", description: "Préparer les prochains services", icon: CalendarCheck, tone: "bg-violet-50 text-violet-700" },
];

function Stat({ label, value, icon: Icon, tone, to, detail }) {
  return (
    <Link to={to} className={`${panelStyle} group flex min-h-[148px] flex-col p-4 transition hover:-translate-y-0.5 hover:border-platelio-peach hover:shadow-admin-hover sm:p-5`}>
      <div className="flex items-center justify-between gap-2">
        <span className={`grid h-11 w-11 place-items-center rounded-2xl ${tone}`}><Icon size={22} strokeWidth={2} /></span>
        <ArrowUpRight size={17} className="text-platelio-muted-border transition group-hover:text-platelio-primary" />
      </div>
      <p className="mt-4 text-3xl font-extrabold leading-none tracking-tight tabular-nums">{value}</p>
      <p className="mt-2 text-sm font-semibold text-platelio-muted">{label}</p>
      {detail && <p className="mt-1 text-xs text-platelio-muted">{detail}</p>}
    </Link>
  );
}

function SeeAll({ to, children }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1.5 text-xs font-bold text-platelio-primary hover:underline sm:text-sm">
      {children} <ArrowRight size={15} />
    </Link>
  );
}

function TodaySchedule({ assignments, names }) {
  if (!assignments.length) return <Empty icon={CalendarDays} title="Aucune affectation aujourd’hui" description="Retrouvez les prochains horaires dans le planning." />;
  return (
    <ul className="divide-y divide-platelio-border">
      {assignments.map((item) => (
        <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-platelio-subtle text-platelio-primary"><Clock3 size={18} /></span>
          <div className="min-w-0 flex-1">
            <p className="break-words text-sm font-bold">{names[item.employeId] || `Employé #${item.employeId}`}</p>
            <p className="mt-0.5 text-xs text-platelio-muted">{item.poste || "—"}</p>
          </div>
          <span className="whitespace-nowrap rounded-lg bg-platelio-accent-soft px-2.5 py-1.5 text-xs font-bold text-platelio-accent-text tabular-nums">
            {formatTime(item.heureDebut)} – {formatTime(item.heureFin)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function RecentActivity({ actions, names }) {
  if (!actions.length) return <Empty icon={ClipboardList} title="Aucune opération" description="Les opérations enregistrées apparaîtront ici." />;
  return (
    <ul className="divide-y divide-platelio-border">
      {actions.map((action) => (
        <li key={action.id} className="flex items-start gap-3 px-4 py-4 sm:px-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-platelio-gold-soft text-amber-800"><ClipboardList size={18} /></span>
          <div className="min-w-0 flex-1">
            <p className="break-words text-sm font-bold capitalize">{actionLabel(action.typeAction)}</p>
            <p className="mt-0.5 break-words text-xs leading-relaxed text-platelio-muted">{names[action.employeId] || `Employé #${action.employeId}`}{action.details && ` · ${action.details}`}</p>
            <p className="mt-1 text-[11px] text-platelio-muted">{formatDate(action.dateAction, true)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Overview() {
  const { user } = useAuth();
  const today = localDate();

  // Les indicateurs proviennent des mêmes endpoints que les pages de gestion.
  const load = useCallback(async (signal) => {
    const [employees, planning, journal] = await Promise.all([
      getAllEmployees(signal),
      getPlanning({ debut: today, fin: today }, signal),
      getJournal({ page: 1, taille: 5 }, signal),
    ]);
    return { employees, planning, journal };
  }, [today]);

  const { data, loading, error, refresh } = useRequest(load);
  const names = Object.fromEntries((data?.employees || []).map((e) => [e.id, employeeName(e)]));
  const dateLabel = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(new Date());
  const activeCount = data?.employees.filter((e) => e.actif).length;
  const ready = !!data && !loading && !error;

  return (
    <div className="space-y-6">
      <PageHeading title="Vue d’ensemble">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-platelio-panel bg-white px-3.5 py-2 text-xs font-semibold capitalize text-platelio-muted sm:text-sm"><CalendarDays size={17} className="text-platelio-primary" />{dateLabel}</span>
          <button type="button" className={secondaryButton} onClick={refresh} disabled={loading} aria-label="Actualiser la vue d’ensemble">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /><span className="hidden sm:inline">Actualiser</span>
          </button>
        </div>
      </PageHeading>

      <section className="relative isolate flex min-h-[212px] flex-col justify-center overflow-hidden rounded-[28px] border border-platelio-panel bg-white px-6 py-8 shadow-admin sm:px-9 sm:py-10">
        <img src={heroImage} alt="" className="pointer-events-none absolute inset-y-0 right-0 -z-20 h-full w-full object-cover object-right opacity-25 sm:w-3/5 sm:opacity-100" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-white via-white/95 to-white/20 sm:via-white sm:to-transparent" />
        <div className="max-w-[510px]">
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-[38px]">Bonjour, <span className="text-platelio-primary">{user?.prenom || user?.nom || "responsable"}.</span></h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-platelio-muted">Pilotez votre restaurant, organisez votre équipe et retrouvez les opérations de la journée.</p>
          <Link to={A.EMPLOYEES} className={`${primaryButton} mt-5 !rounded-full`}>Gérer le personnel <ArrowRight size={17} /></Link>
        </div>
      </section>

      {loading && <Panel><Loading /></Panel>}
      {error && <ErrorNotice message={error} retry={refresh} />}
      {ready && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <Stat label="Employés" value={data.employees.length} icon={UsersRound} tone="bg-platelio-accent-soft text-platelio-primary" to={A.EMPLOYEES} />
          <Stat label="Comptes actifs" value={activeCount} icon={UserCheck} tone="bg-emerald-50 text-emerald-700" to={A.EMPLOYEES} />
          <Stat label="Affectations du jour" value={data.planning.length} icon={CalendarDays} tone="bg-platelio-gold-soft text-amber-800" to={A.PLANNING} />
          <Stat label="Opérations journalisées" value={data.journal.total} icon={ClipboardList} tone="bg-violet-50 text-violet-700" to={A.JOURNAL} />
        </div>
      )}

      <section aria-labelledby="admin-quick-links">
        <h2 id="admin-quick-links" className="mb-3 text-lg font-bold tracking-tight">Accès rapides</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {quickLinks.map(({ to, title, description, icon: Icon, tone }) => (
            <Link key={to} to={to} className={`${panelStyle} group flex items-center gap-3 p-4 transition hover:border-platelio-peach hover:shadow-admin-hover`}>
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${tone}`}><Icon size={23} strokeWidth={1.9} /></span>
              <div className="min-w-0 flex-1"><p className="text-sm font-bold">{title}</p><p className="mt-1 text-xs leading-snug text-platelio-muted">{description}</p></div>
              <ArrowUpRight size={17} className="shrink-0 text-platelio-muted-border group-hover:text-platelio-primary" />
            </Link>
          ))}
        </div>
      </section>
      {ready && (
        <div className="grid items-start gap-4 xl:grid-cols-2">
          <Panel title="Planning du jour" action={<SeeAll to={A.PLANNING}>Planning</SeeAll>}>
            <TodaySchedule assignments={data.planning.slice(0, 5)} names={names} />
          </Panel>
          <Panel title="Dernières opérations" action={<SeeAll to={A.JOURNAL}>Journal</SeeAll>}>
            <RecentActivity actions={data.journal.elements} names={names} />
          </Panel>
        </div>
      )}
    </div>
  );
}
