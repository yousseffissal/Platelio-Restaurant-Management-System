import { createContext, useContext } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Star, Eye, EyeOff,
  Loader2,
  X,
} from "lucide-react";
import { secondaryButton, panelStyle } from "../styles";
import NumberedPagination from "../../../orders/NumberedPagination";
import { useDashboardPreferences } from "../../shared/dashboardPreferences";
import BaseModal from "../../../components/Modal";

export function PageHeading({ title, description, children }) {
  const prefs = useDashboardPreferences();
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1
          className="text-[28px] font-extrabold leading-tight tracking-tight text-platelio-dark sm:text-[34px]"
        >
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-platelio-muted">{description}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {prefs?.canFavorite && <button
          type="button"
          onClick={prefs.toggleFavorite}
          aria-pressed={prefs.favorites.includes(prefs.path)}
          title="Accès rapide"
          className={secondaryButton}
        >
          <Star
            size={18}
            className={prefs.favorites.includes(prefs.path) ? "fill-amber-400 text-amber-600" : ""}
          />
          {prefs.favorites.includes(prefs.path) ? "Épinglé" : "Épingler"}
        </button>}
        {prefs?.canToggleCharts && <button
          type="button"
          onClick={prefs.toggleCharts}
          aria-expanded={prefs.showCharts}
          className={secondaryButton}
        >{prefs.showCharts ? <EyeOff size={18} /> : <Eye size={18} />} {prefs.showCharts ? "Masquer les graphiques" : "Afficher les graphiques"}</button>}
        {children}
      </div>
      {prefs?.notice && prefs.canFavorite && !prefs.favorites.includes(prefs.path) && <p role="status" className="w-full text-sm font-medium text-amber-800">
        {prefs.notice}
      </p>}
    </div>
  );
}

const PanelContext = createContext(false);

export function Panel({ title, children, action, className = "" }) {
  return (
    <section className={panelStyle + " " + className}>
      {title && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b border-platelio-border px-5 py-5"
        >
          <h2 className="text-base font-bold tracking-tight text-platelio-dark">{title}</h2>
          {action}
        </div>
      )}
      <PanelContext.Provider value={true}>{children}</PanelContext.Provider>
    </section>
  );
}

export function Loading() {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-3 px-5 py-14 text-sm text-platelio-muted"
    >
      <Loader2 className="h-5 w-5 animate-spin text-platelio-primary" />{" "}
      Chargement…
    </div>
  );
}

export function ErrorNotice({ message, retry, contained, state = false }) {
  const inside = useContext(PanelContext);
  if (!message) return null;
  if (state) return <div
    role="alert"
    className={`flex min-h-[180px] flex-col items-center justify-center gap-3 px-5 py-8 text-center text-sm text-red-700 ${(contained ?? inside)?"":"rounded-2xl border border-dashed border-red-200"}`}
  >
    <AlertCircle size={25} />
    <span className="break-words">
      {message}
    </span>
    {retry&&<button className={secondaryButton} onClick={retry}>Réessayer</button>}
  </div>;
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
    >
      <AlertCircle className="h-5 w-5 shrink-0" />
      <span className="min-w-0 flex-1">{message}</span>
      {retry && (
        <button
          type="button"
          onClick={retry}
          className="font-semibold underline underline-offset-4"
        >
          Réessayer
        </button>
      )}
    </div>
  );
}

export function SuccessNotice({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
    >
      <CheckCircle2 className="h-5 w-5 shrink-0" />
      <span className="flex-1">{message}</span>
      <button
        type="button"
        aria-label="Fermer la notification"
        onClick={onDismiss}
      >
        <X size={18} />
      </button>
    </div>
  );
}

export function Empty({ icon: Icon, title, description, contained }) {
  const inside = useContext(PanelContext);
  const embedded = contained ?? inside;
  return (
    <div
      className={`flex min-h-[180px] flex-1 flex-col items-center justify-center px-5 py-8 text-center ${embedded ? "" : "rounded-2xl border border-dashed border-platelio-border-strong"}`}
    >
      {Icon && (
        <div className="mb-4 rounded-2xl bg-platelio-cream/60 p-4 text-platelio-primary">
          <Icon size={25} />
        </div>
      )}
      <p className="font-semibold">{title}</p>
      {description && (
        <p className="mt-1 text-sm text-platelio-muted">{description}</p>
      )}
    </div>
  );
}

export function Pagination({ data, onPage }) {
  return <div className="border-t border-platelio-border px-5">
    <NumberedPagination data={data} onPage={onPage} />
  </div>;
}

export function Field({ label, children }) {
  return (
    <label className="block min-w-0 space-y-1.5 text-sm font-medium text-platelio-dark">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${active ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-stone-400"}`}
      />
      {active ? "Actif" : "Inactif"}
    </span>
  );
}

// Le même composant est utilisé par les fenêtres de confirmation de toute l’application.
export function Modal(props) {
  return <BaseModal {...props} appearance="admin">
    <PanelContext.Provider value={true}>
      {props.children}
    </PanelContext.Provider>
  </BaseModal>;
}
