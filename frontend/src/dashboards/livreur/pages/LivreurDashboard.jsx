import DashboardShell from "../../../components/DashboardShell";
import StaffOrders from "../../../orders/StaffOrders";

export default function LivreurDashboard() {
  return <DashboardShell title="Espace livraison"><StaffOrders role="LIVREUR" /></DashboardShell>;
}
