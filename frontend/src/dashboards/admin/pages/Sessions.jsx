import { useCallback, useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import SessionManager from "../../../components/SessionManager";
import { getAllEmployees } from "../api/adminApi";
import useRequest from "../hooks/useRequest";
import {
  PageHeading,
  Panel,
  Loading,
  ErrorNotice,
  Field,
} from "../components/AdminUI";
import { inputStyle } from "../styles";
import { employeeName, roleLabel } from "../utils";

export default function Sessions() {
  const { user } = useAuth();
  const [employeeId, setEmployeeId] = useState("");
  const load = useCallback((signal) => getAllEmployees(signal), []);
  const { data, loading, error, refresh } = useRequest(load);

  return (
    <div className="space-y-6">
      <PageHeading
        title="Sessions"
        description="Gérez vos connexions et celles du personnel."
      />
      <Panel>
        <div className="p-5">
          <Field label="Compte">
            <select
              className={inputStyle}
              value={employeeId}
              onChange={(event) => setEmployeeId(event.target.value)}
            >
              <option value="">Mes sessions — {employeeName(user)}</option>
              {(data || [])
                .filter((e) => String(e.id) !== String(user?.id))
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {employeeName(e)} · {e.matricule} · {roleLabel(e.role)}
                    {!e.actif ? " (inactif)" : ""}
                  </option>
                ))}
            </select>
          </Field>
          {loading && <Loading />}
          {error && (
            <div className="mt-3">
              <ErrorNotice message={error} retry={refresh} />
            </div>
          )}
        </div>
      </Panel>
      <SessionManager
        appearance="admin"
        key={employeeId || "self"}
        employeeId={employeeId ? Number(employeeId) : null}
      />
    </div>
  );
}
