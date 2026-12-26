import DashboardShell from "../../../components/DashboardShell";
import { ROLES } from "../../../tools/roles";

export default function AdminDashboard() {
  return <DashboardShell role={ROLES.ADMIN} />;
}
