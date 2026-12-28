// Définit la structure commune aux pages du portail client.
import { Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import ClientAuthProvider from "../context/ClientAuthProvider";
import CartNotification from "./CartNotification";
import ClientHeader from "./ClientHeader";
import ClientFooter from "./ClientFooter";
import ClientPreferencesNotice from "./ClientPreferencesNotice";

export default function ClientLayout() {
  return (
    <div className="min-h-screen bg-client-background text-client-ink">
      <ClientAuthProvider>
        <ClientShell />
      </ClientAuthProvider>
    </div>
  );
}
function ClientShell() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <ClientHeader />
      {/* Le contenu seul couvre au moins un écran : le pied de page reste en dessous. */}
      <main
        id="client-main"
        className="flex min-h-screen flex-col justify-start bg-client-background bg-food-pattern bg-pattern bg-repeat pt-[80px] sm:pt-[88px] tablet:pt-[98px]"
      >
        <ClientPreferencesNotice />
        <Outlet />
      </main>
      <ClientFooter />
      <CartNotification />
    </>
  );
}
