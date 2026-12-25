
import DashboardShell from "../../../components/DashboardShell";
import StaffOrders from "../../../orders/StaffOrders";

export default function CuisinierDashboard() {
  return (
    <DashboardShell title="Espace cuisine">
      <StaffOrders role="CUISINIER" />
    </DashboardShell>
  );
}
