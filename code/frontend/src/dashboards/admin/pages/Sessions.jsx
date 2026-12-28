import {useState} from "react";
import SessionManager from "../../../components/SessionManager";
import {getAllEmployees} from "../api/adminApi";
import useRequest from "../hooks/useRequest";
import {PageHeading,Panel,Field,ErrorNotice} from "../components/AdminUI";
import {inputStyle} from "../styles";
import {employeeName,roleLabel} from "../utils";

export default function Sessions() {
  const employees = useRequest(getAllEmployees);
  const [id,setId] = useState("");
  return <div className="space-y-5">
    <PageHeading title="Sessions" />
    <ErrorNotice message={employees.error} />
    <Panel>
      <div className="max-w-lg p-4">
        <Field label="Personnel">
          <select
            aria-label="Personnel"
            className={inputStyle}
            value={id}
            onChange={e=>setId(e.target.value)}
          >
            <option value="">Tout le personnel</option>
            {(employees.data||[]).filter(e=>e.actif).map(e=><option key={e.id} value={e.id}>{employeeName(e)} · {roleLabel(e.role)}</option>)}
          </select>
        </Field>
      </div>
    </Panel>
    <SessionManager allPersonnel employeeId={id || null} appearance="admin" />
  </div>;
}
