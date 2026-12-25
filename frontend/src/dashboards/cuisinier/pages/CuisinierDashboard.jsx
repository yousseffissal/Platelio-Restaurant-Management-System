import DashboardShell from "../../../components/DashboardShell";
import StaffOrders from "../../../orders/StaffOrders";

export default function CuisinierDashboard() {
  return <DashboardShell title="Espace cuisine"><StaffOrders role="CUISINIER" /></DashboardShell>;
import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { Header } from "../components/shared";

export default function CuisinierDashboard() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="min-h-screen bg-platelio-background text-platelio-dark lg:flex">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="min-w-0 flex-1">
        <Header onMenu={() => setMenuOpen(true)} />
        <main className="mx-auto max-w-[1550px] px-4 py-7 sm:px-7 lg:px-9 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
