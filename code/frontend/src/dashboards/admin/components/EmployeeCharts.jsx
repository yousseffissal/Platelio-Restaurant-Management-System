import { useDashboardPreferences } from "../../shared/dashboardPreferences";

import {
  UsersRound,
  UserCheck,
  UserX,
  Percent,
} from "lucide-react";

import {
  ChartPanel,
  AdminBarChart,
  AdminDonutChart,
} from "./AdminCharts";

import { roleLabel } from "../utils";

function EmployeeStat({
  label,
  value,
  icon: Icon,
  tone,
}) {
  return (
    <div
      className="flex items-center gap-4 rounded-2xl border border-platelio-panel bg-white p-5 shadow-sm"
    >
      <div
        className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${tone}`}
      >
        <Icon size={23} />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-platelio-muted">
          {label}
        </p>
        <p className="mt-1 text-2xl font-extrabold tabular-nums">
          {value}
        </p>
      </div>
    </div>
  );
}

export default function EmployeeCharts({
  employees = [],
}) {
  const showCharts = useDashboardPreferences()?.showCharts !== false;
  const total = employees.length;

  const active = employees.filter(
    (employee) => employee.actif,
  ).length;

  const inactive = total - active;

  const activeRate =
    total > 0 ? (active / total) * 100 : 0;

  const roleGroups = employees.reduce(
    (groups, employee) => {
      const role = employee.role || "AUTRE";

      if (!groups[role]) {
        groups[role] = {
          name: roleLabel(role),
          actifs: 0,
          inactifs: 0,
          total: 0,
        };
      }

      groups[role].total += 1;

      if (employee.actif) {
        groups[role].actifs += 1;
      } else {
        groups[role].inactifs += 1;
      }

      return groups;
    },
    {},
  );

  const roleData = Object.values(roleGroups)
    .sort((a, b) => b.total - a.total);

  const distribution = roleData.map((role) => ({
    name: role.name,
    value: role.total,
  }));

  const accountData = [
    {
      name: "Actifs",
      value: active,
      color: "#22A06B",
    },
    {
      name: "Désactivés",
      value: inactive,
      color: "#C03221",
    },
  ];

  return (
    <section className="min-w-0 space-y-5">
      <div>
        <h2 className="text-lg font-bold">
          Analyse du personnel
        </h2>
        <p className="mt-1 text-sm text-platelio-muted">
          Répartition et état des comptes de
          l’ensemble du personnel.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <EmployeeStat
          label="Total employés"
          value={total}
          icon={UsersRound}
          tone="bg-platelio-accent-soft text-platelio-primary"
        />
        <EmployeeStat
          label="Comptes actifs"
          value={active}
          icon={UserCheck}
          tone="bg-emerald-50 text-emerald-700"
        />
        <EmployeeStat
          label="Comptes désactivés"
          value={inactive}
          icon={UserX}
          tone="bg-red-50 text-red-700"
        />
        <EmployeeStat
          label="Taux d’activation"
          value={
            total > 0
              ? `${activeRate.toFixed(1)} %`
              : "—"
          }
          icon={Percent}
          tone="bg-amber-50 text-amber-700"
        />
      </div>
      {showCharts && <>
        <div className="grid gap-5 xl:grid-cols-2">
          <ChartPanel
            title="Répartition par fonction"
            description="Nombre d’employés pour chaque rôle"
          >
            <AdminDonutChart data={distribution} />
          </ChartPanel>
          <ChartPanel
            title="État des comptes"
            description="Comptes actifs et désactivés"
          >
            <AdminDonutChart data={accountData} />
          </ChartPanel>
        </div>
        <ChartPanel
          title="Effectifs par fonction"
          description="Comparaison des comptes actifs et désactivés pour chaque rôle"
        >
          <AdminBarChart
            data={roleData}
            xKey="name"
            height={300}
            series={[
            {
              key: "actifs",
              label: "Actifs",
              color: "#22A06B",
            },
            {
              key: "inactifs",
              label: "Désactivés",
              color: "#C03221",
            },
          ]}
          />
        </ChartPanel>
        <ChartPanel
          title="Composition de l’équipe"
          description="Part de chaque fonction dans l’effectif total"
        >
          <div className="space-y-5">
            {roleData.map((role) => {
            const percentage =
              total > 0
                ? (role.total / total) * 100
                : 0;

            return (
              <div key={role.name}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold">
                    {role.name}
                  </span>
                  <span className="text-sm font-bold tabular-nums">
                    {role.total} employé(s)
                    {" · "}
                    {percentage.toFixed(1)} %
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-platelio-primary transition-all duration-500"
                    style={{
                      width: `${percentage}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
            {!roleData.length && (
            <p className="py-8 text-center text-sm text-platelio-muted">
              Aucun employé disponible.
            </p>
          )}
          </div>
        </ChartPanel>
      </>}
    </section>
  );
}
