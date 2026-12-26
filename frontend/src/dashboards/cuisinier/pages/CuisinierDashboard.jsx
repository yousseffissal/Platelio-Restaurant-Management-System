import DashboardShell from "../../../components/DashboardShell";
import { ROLES } from "../../../tools/roles";

export default function CuisinierDashboard() {
  return <DashboardShell role={ROLES.CUISINIER} />;
}
