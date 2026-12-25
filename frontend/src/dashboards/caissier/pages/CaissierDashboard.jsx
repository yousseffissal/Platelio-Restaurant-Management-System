import DashboardShell from "../../../components/DashboardShell";
import StaffOrders from "../../../orders/StaffOrders";

export default function CaissierDashboard() {
  return <DashboardShell title="Espace caisse"><StaffOrders role="CAISSIER" /></DashboardShell>;
}
