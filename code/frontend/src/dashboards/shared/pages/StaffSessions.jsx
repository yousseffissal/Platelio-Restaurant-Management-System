import SessionManager from "../../../components/SessionManager";
import { PageHeading } from "../../admin/components/AdminUI";

export default function StaffSessions() {
  return (
    <div className="space-y-6">
      <PageHeading
        title="Mes sessions"
        description="Consultez et gérez les connexions de votre compte."
      />
      <SessionManager appearance="admin" />
    </div>
  );
}
