import DashboardShell from "../../../components/DashboardShell";
import { ROLES } from "../../../tools/roles";

export default function LivreurDashboard() {
  return <DashboardShell role={ROLES.LIVREUR} />;
}
