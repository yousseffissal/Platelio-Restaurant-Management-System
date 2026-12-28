import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { DashboardPreferences } from "../dashboards/shared/dashboardPreferences";
import { useAuth } from "../context/AuthContext";
import Header from "../dashboards/admin/components/Header";
import Sidebar from "../dashboards/admin/components/Sidebar";
import { dashboardNavigation } from "../dashboards/dashboardNavigation";

/** Le même cadre, la même palette et les mêmes composants pour tout le personnel. */
export default function DashboardShell({ role, children }) {
  const space = dashboardNavigation[role];
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <DashboardPreferences key={role + ":" + user?.id} role={role} userId={user?.id}>
      <div
        className="theme-admin min-h-screen bg-platelio-background text-platelio-dark lg:flex lg:items-start lg:gap-4 lg:p-4"
      >
        <Sidebar space={space} open={menuOpen} onClose={closeMenu} />
        <div className="min-w-0 flex-1">
          <Header space={space} onMenu={() => setMenuOpen(true)} menuOpen={menuOpen} />
          <main
            id="admin-main"
            className="mx-auto w-full max-w-[1720px] px-3 pb-10 pt-5 sm:px-6 sm:pt-7 lg:px-3 xl:px-5"
          >
            {children ?? <Outlet />}
          </main>
        </div>
      </div>
    </DashboardPreferences>
  );
}
