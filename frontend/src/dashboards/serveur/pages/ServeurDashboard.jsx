import DashboardShell from "../../../components/DashboardShell";
import StaffOrders from "../../../orders/StaffOrders";

export default function ServeurDashboard() {
  return <DashboardShell title="Espace serveur"><StaffOrders role="SERVEUR" /></DashboardShell>;
}
