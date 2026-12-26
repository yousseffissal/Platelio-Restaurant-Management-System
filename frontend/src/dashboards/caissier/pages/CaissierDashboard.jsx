import DashboardShell from "../../../components/DashboardShell";
import { ROLES } from "../../../tools/roles";

export default function CaissierDashboard() {
  return <DashboardShell role={ROLES.CAISSIER} />;
}
