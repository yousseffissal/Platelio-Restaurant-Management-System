import DashboardShell from "../../../components/DashboardShell";
import { ROLES } from "../../../tools/roles";

export default function ServeurDashboard() {
  return <DashboardShell role={ROLES.SERVEUR} />;
}
