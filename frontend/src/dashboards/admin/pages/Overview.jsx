import { ADMIN_ROUTES as A } from "../../../routers/router";
import { useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  CalendarDays,
  ClipboardList,
  UserCheck,
  UsersRound,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { getAllEmployees, getJournal, getPlanning } from "../api/adminApi";
import useRequest from "../hooks/useRequest";
import {
  ErrorNotice,
  Loading,
  PageHeading,
  Panel,
} from "../components/AdminUI";
import ActivityTable from "../components/ActivityTable";
import ScheduleTable from "../components/ScheduleTable";
import { employeeName, localDate } from "../utils";

function Stat({ label, value, icon: Icon, tone, to }) {
  return (
    <Link
      to={to}
      className="group rounded-2xl border border-platelio-panel bg-white p-5 shadow-[0_3px_16px_rgba(56,29,42,0.035)] transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="flex items-center justify-between">
        <span className={`rounded-xl p-3 ${tone}`}>
          <Icon size={22} strokeWidth={1.8} />
        </span>
        <ArrowUpRight
          size={17}
          className="text-platelio-muted-border group-hover:text-platelio-primary"
        />
      </div>
      <p className="mt-4 text-[30px] font-bold leading-none tracking-tight">
        {value}
      </p>
      <p className="mt-2 text-sm font-medium text-platelio-muted">{label}</p>
    </Link>
  );
}

export default function Overview() {
  const { user } = useAuth();
  const today = localDate();
  const load = useCallback(
    async (signal) => {
      const [employees, planning, journal] = await Promise.all([
        getAllEmployees(signal),
        getPlanning({ debut: today, fin: today }, signal),
        getJournal({ page: 1, taille: 5 }, signal),
      ]);
      return { employees, planning, journal };
    },
    [today],
  );
  const { data, loading, error, refresh } = useRequest(load);
  const names = Object.fromEntries(
    (data?.employees || []).map((e) => [e.id, employeeName(e)]),
  );
  const dateLabel = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="space-y-6">
      <PageHeading title="Vue d’ensemble">
        <span className="text-sm font-medium capitalize text-platelio-muted">
          {dateLabel}
        </span>
      </PageHeading>
      <section className="relative isolate overflow-hidden rounded-2xl bg-platelio-dark px-6 py-8 text-white sm:px-9 sm:py-10">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-36 -z-10 h-96 w-96 rounded-full border-[60px] border-platelio-accent/20"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-28 right-9 -z-10 h-64 w-64 rounded-full border-[34px] border-platelio-peach/10"
        />
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Bonjour, {user?.prenom || user?.nom || "responsable"}.
        </h2>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-platelio-peach/90">
          Retrouvez votre équipe, les affectations du jour et les dernières
          opérations.
        </p>
        <Link
          to={A.EMPLOYEES}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-platelio-peach px-4 py-3 text-sm font-bold text-platelio-dark transition hover:bg-platelio-cream"
        >
          Gérer l’équipe <ArrowRight size={16} />
        </Link>
      </section>
      {loading && (
        <Panel>
          <Loading />
        </Panel>
      )}
      {error && <ErrorNotice message={error} retry={refresh} />}
      {data && !loading && !error && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat
              label="Employés au total"
              value={data.employees.length}
              icon={UsersRound}
              tone="bg-platelio-cream/70 text-platelio-primary"
              to={A.EMPLOYEES}
            />
            <Stat
              label="Comptes actifs"
              value={data.employees.filter((e) => e.actif).length}
              icon={UserCheck}
              tone="bg-emerald-50 text-emerald-700"
              to={A.EMPLOYEES}
            />
            <Stat
              label="Affectations aujourd’hui"
              value={data.planning.length}
              icon={CalendarDays}
              tone="bg-platelio-accent-soft text-platelio-accent-text"
              to={A.PLANNING}
            />
            <Stat
              label="Actions · 30 derniers jours"
              value={data.journal.total}
              icon={ClipboardList}
              tone="bg-platelio-blush text-platelio-dark"
              to={A.JOURNAL}
            />
          </div>
          <Panel
            title="Planning du jour"
            action={
              <Link
                to={A.PLANNING}
                className="flex items-center gap-2 text-sm font-semibold text-platelio-primary hover:underline"
              >
                Voir le planning <ArrowRight size={16} />
              </Link>
            }
          >
            <ScheduleTable
              assignments={data.planning.slice(0, 5)}
              names={names}
            />
          </Panel>
          <Panel
            title="Dernières opérations"
            action={
              <Link
                to={A.JOURNAL}
                className="flex items-center gap-2 text-sm font-semibold text-platelio-primary hover:underline"
              >
                Voir le journal <ArrowRight size={16} />
              </Link>
            }
          >
            <ActivityTable actions={data.journal.elements} names={names} />
          </Panel>
        </>
      )}
    </div>
  );
}
