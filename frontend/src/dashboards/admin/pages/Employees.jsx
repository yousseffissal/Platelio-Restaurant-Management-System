
import { useCallback, useState } from "react";

import {
  Plus,
  Power,
  RefreshCw,
  UsersRound,
} from "lucide-react";

import { useAuth } from "../../../context/AuthContext";
import { ROLES } from "../../../tools/roles";

import {
  getEmployees,
  getAllEmployees,
  setEmployeeActive,
} from "../api/adminApi";

import useRequest from "../hooks/useRequest";

import {
  Empty,
  ErrorNotice,
  Field,
  Loading,
  PageHeading,
  Pagination,
  Panel,
  StatusBadge,
  SuccessNotice,
} from "../components/AdminUI";

import ConfirmDialog from "../components/ConfirmDialog";
import EmployeeForm from "../components/EmployeeForm";
import EmployeeCharts from "../components/EmployeeCharts";

import {
  employeeName,
  errorMessage,
  initials,
  roleLabel,
} from "../utils";

import {
  inputStyle,
  primaryButton,
  secondaryButton,
  tableCell,
  tableHead,
} from "../styles";

export default function Employees() {
  const { user } = useAuth();

  const [page, setPage] = useState(1);
  const [role, setRole] = useState("");

  const [createOpen, setCreateOpen] =
    useState(false);

  const [selected, setSelected] =
    useState(null);

  const [busy, setBusy] = useState(false);

  const [mutationError, setMutationError] =
    useState("");

  const [success, setSuccess] = useState("");

  const [showCharts, setShowCharts] =
    useState(true);

  const load = useCallback(
    (signal) =>
      getEmployees(
        {
          page,
          taille: 10,
          ...(role ? { role } : {}),
        },
        signal,
      ),
    [page, role],
  );

  const {
    data,
    loading,
    error,
    refresh,
  } = useRequest(load);

  const loadAllEmployees = useCallback(
    (signal) => getAllEmployees(signal),
    [],
  );

  const allEmployees = useRequest(
    loadAllEmployees,
  );

  function refreshAll() {
    refresh();
    allEmployees.refresh();
  }

  function created() {
    setCreateOpen(false);

    setSuccess("L’employé a été créé.");

    setPage(1);

    refreshAll();
  }

  function openActivation(employee) {
    setMutationError("");
    setSelected(employee);
  }

  async function confirmActivation() {
    if (busy || !selected) return;

    setBusy(true);
    setMutationError("");

    try {
      await setEmployeeActive(
        selected.id,
        !selected.actif,
      );

      setSuccess(
        selected.actif
          ? "Le compte a été désactivé."
          : "Le compte a été activé.",
      );

      setSelected(null);

      refreshAll();
    } catch (err) {
      setMutationError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-w-0 space-y-6">
      <PageHeading
        title="Employés"
        description="Gérez les comptes, les accès et la répartition du personnel."
      >
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={secondaryButton}
            disabled={
              loading || allEmployees.loading
            }
            onClick={refreshAll}
          >
            <RefreshCw
              size={17}
              className={
                loading || allEmployees.loading
                  ? "animate-spin"
                  : ""
              }
            />

            Actualiser
          </button>

          <button
            type="button"
            className={primaryButton}
            onClick={() => setCreateOpen(true)}
          >
            <Plus size={19} />

            Nouvel employé
          </button>
        </div>
      </PageHeading>

      <SuccessNotice
        message={success}
        onDismiss={() => setSuccess("")}
      />

      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">
          Statistiques
        </h2>

        <button
          type="button"
          className={secondaryButton}
          onClick={() =>
            setShowCharts((value) => !value)
          }
        >
          {showCharts
            ? "Masquer les graphiques"
            : "Afficher les graphiques"}
        </button>
      </div>

      {showCharts && (
        <>
          <ErrorNotice
            message={allEmployees.error}
            retry={allEmployees.refresh}
          />

          {allEmployees.loading &&
          !allEmployees.data ? (
            <Panel>
              <Loading />
            </Panel>
          ) : (
            !allEmployees.error &&
            allEmployees.data && (
              <EmployeeCharts
                employees={allEmployees.data}
              />
            )
          )}
        </>
      )}

      <Panel title="Liste des employés">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-platelio-border p-5">
          <div className="w-full sm:max-w-xs">
            <Field label="Filtrer par rôle">
              <select
                className={inputStyle}
                value={role}
                onChange={(event) => {
                  setRole(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">
                  Tous les rôles
                </option>

                {Object.values(ROLES).map(
                  (value) => (
                    <option
                      key={value}
                      value={value}
                    >
                      {roleLabel(value)}
                    </option>
                  ),
                )}
              </select>
            </Field>
          </div>

          {data && (
            <p className="pb-2 text-sm font-medium text-platelio-muted">
              {data.total} employé(s)
            </p>
          )}
        </div>

        {loading ? (
          <Loading />
        ) : error ? (
          <div className="p-5">
            <ErrorNotice
              message={error}
              retry={refresh}
            />
          </div>
        ) : (
          data && (
            <>
              {!data.elements.length ? (
                <Empty
                  icon={UsersRound}
                  title="Aucun employé"
                  description="Modifiez le filtre ou créez un nouveau compte."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] border-collapse text-left">
                    <thead className="bg-platelio-subtle">
                      <tr>
                        <th
                          scope="col"
                          className={tableHead}
                        >
                          Employé
                        </th>

                        <th
                          scope="col"
                          className={tableHead}
                        >
                          Matricule
                        </th>

                        <th
                          scope="col"
                          className={tableHead}
                        >
                          Rôle
                        </th>

                        <th
                          scope="col"
                          className={tableHead}
                        >
                          Téléphone
                        </th>

                        <th
                          scope="col"
                          className={tableHead}
                        >
                          Statut
                        </th>

                        <th
                          scope="col"
                          className={`${tableHead} text-right`}
                        >
                          Actions
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-platelio-border">
                      {data.elements.map(
                        (employee) => {
                          const ownAccount =
                            String(employee.id) ===
                            String(user?.id);

                          return (
                            <tr
                              key={employee.id}
                              className="hover:bg-platelio-background/70"
                            >
                              <td className={tableCell}>
                                <div className="flex items-center gap-3">
                                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-platelio-cream/80 text-xs font-bold">
                                    {initials(employee)}
                                  </span>

                                  <div>
                                    <p className="font-semibold">
                                      {employeeName(
                                        employee,
                                      )}

                                      {ownAccount && (
                                        <span className="ml-1 text-xs font-normal text-platelio-muted">
                                          (vous)
                                        </span>
                                      )}
                                    </p>

                                    <p className="mt-0.5 text-xs text-platelio-muted">
                                      {employee.email ||
                                        "—"}
                                    </p>
                                  </div>
                                </div>
                              </td>

                              <td
                                className={`${tableCell} text-platelio-muted`}
                              >
                                {employee.matricule}
                              </td>

                              <td className={tableCell}>
                                {roleLabel(
                                  employee.role,
                                )}
                              </td>

                              <td
                                className={`${tableCell} whitespace-nowrap`}
                              >
                                {employee.telephone ||
                                  "—"}
                              </td>

                              <td className={tableCell}>
                                <StatusBadge
                                  active={employee.actif}
                                />
                              </td>

                              <td
                                className={`${tableCell} text-right`}
                              >
                                <button
                                  type="button"
                                  disabled={
                                    ownAccount &&
                                    employee.actif
                                  }
                                  title={
                                    ownAccount
                                      ? "Votre propre compte"
                                      : undefined
                                  }
                                  className={`${secondaryButton} whitespace-nowrap px-3 text-xs ${
                                    employee.actif
                                      ? "text-platelio-primary"
                                      : "text-emerald-700"
                                  }`}
                                  onClick={() =>
                                    openActivation(
                                      employee,
                                    )
                                  }
                                >
                                  <Power size={15} />

                                  {employee.actif
                                    ? "Désactiver"
                                    : "Activer"}
                                </button>
                              </td>
                            </tr>
                          );
                        },
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              <Pagination
                data={data}
                onPage={setPage}
              />
            </>
          )
        )}
      </Panel>

      {createOpen && (
        <EmployeeForm
          onClose={() => setCreateOpen(false)}
          onSaved={created}
        />
      )}

      {selected && (
        <ConfirmDialog
          title={
            selected.actif
              ? "Désactiver le compte"
              : "Activer le compte"
          }
          description={
            selected.actif
              ? `${employeeName(selected)} ne pourra plus accéder à son espace tant que son compte sera inactif.`
              : `${employeeName(selected)} pourra de nouveau se connecter.`
          }
          label={
            selected.actif
              ? "Désactiver"
              : "Activer"
          }
          error={mutationError}
          busy={busy}
          onClose={() => setSelected(null)}
          onConfirm={confirmActivation}
        />
      )}
    </div>
  );
}
