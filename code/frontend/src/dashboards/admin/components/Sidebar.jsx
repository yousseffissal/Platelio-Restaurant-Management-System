import { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import { ChevronRight, ShieldCheck, X } from "lucide-react";

import BrandLogo from "../../../components/BrandLogo";
import { iconButton } from "../styles";
import { dashboardNavigation } from "../../dashboardNavigation";
import { ROLES } from "../../../tools/roles";

function SidebarContent({ space, onClose, mobile = false }) {
  return (
    <>
      <div
        className="flex items-start justify-between gap-2 border-b border-platelio-border px-5 pb-5 pt-6"
      >
        <NavLink
          to={space.home}
          onClick={onClose}
          aria-label={`Platelio — ${space.title}`}
          className="min-w-0"
        >
          <BrandLogo
            variant="full-dark"
            className="h-auto w-36 max-w-full"
          />
          <span className="mt-2 block text-xs font-semibold text-platelio-muted">
            {space.title}
          </span>
        </NavLink>
        {mobile && (
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={onClose}
            className={iconButton}
          >
            <X size={20} />
          </button>
        )}
      </div>
      <nav
        aria-label={`Navigation — ${space.title}`}
        className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-5"
      >
        {space.navigation.map((group) => (
          <div key={group.label}>
            <p
              className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-platelio-muted-light"
            >
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map(({ to, label, icon: Icon, end, parent }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `group relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-platelio-accent ${parent ? "ml-5 border-l border-platelio-border !min-h-9 !py-1.5" : ""} ${
                      isActive
                        ? "bg-platelio-accent-soft text-platelio-primary"
                        : "text-platelio-muted hover:bg-platelio-subtle hover:text-platelio-dark"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        size={19}
                        strokeWidth={isActive ? 2.3 : 1.8}
                        className={
                          isActive
                            ? "shrink-0 text-platelio-primary"
                            : "shrink-0"
                        }
                      />
                      <span className="flex-1">{label}</span>
                      {isActive && (
                        <ChevronRight
                          size={16}
                          className="shrink-0"
                        />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="mx-3 mb-3 flex items-center gap-2.5 rounded-2xl bg-platelio-subtle px-3 py-3">
        <span
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-platelio-primary"
        >
          <ShieldCheck size={19} />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold">
            {space.footer || space.title}
          </p>
          <p className="text-[11px] text-platelio-muted">
            Accès sécurisé
          </p>
        </div>
      </div>
    </>
  );
}

export default function Sidebar({ space = dashboardNavigation[ROLES.ADMIN], open, onClose }) {
  const drawer = useRef(null);

  useEffect(() => {
    const dialog = drawer.current;

    if (!dialog) return;

    if (open && !dialog.open && !window.matchMedia("(min-width: 1024px)").matches) {
      dialog.showModal();
    }

    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");

    const closeOnDesktop = (event) => {
      if (event.matches) {
        onClose();
      }
    };

    desktop.addEventListener("change", closeOnDesktop);

    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [onClose]);

  return (
    <>
      <aside
        className="sticky top-4 hidden h-[calc(100dvh-2rem)] w-[234px] shrink-0 flex-col overflow-hidden rounded-[26px] border border-platelio-panel bg-white shadow-admin lg:flex 2xl:w-[252px]"
      >
        <SidebarContent space={space} onClose={onClose} />
      </aside>
      <dialog
        ref={drawer}
        id="admin-drawer"
        aria-label={`Menu — ${space.title}`}
        className="fixed inset-y-0 left-0 right-auto m-0 h-full max-h-full w-[min(86vw,310px)] max-w-none overflow-hidden border-0 bg-white p-0 text-platelio-dark shadow-2xl backdrop:bg-black/35 backdrop:backdrop-blur-sm"
        onCancel={(event) => {
          event.preventDefault();
          onClose();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onClose();
          }
        }}
      >
        <div className="flex h-full flex-col">
          <SidebarContent space={space} mobile onClose={onClose} />
        </div>
      </dialog>
    </>
  );
}
