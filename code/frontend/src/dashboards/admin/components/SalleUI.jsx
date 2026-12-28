import { Modal } from "./AdminUI";
import { panelStyle } from "../styles";

export function CountCard({ label, value, icon: Icon, tone }) {
  return (
    <div className={`${panelStyle} flex items-center gap-4 p-4 sm:p-5`}>
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${tone}`}>
        <Icon size={23} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-platelio-muted">{label}</p>
        <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">{value}</p>
      </div>
    </div>
  );
}

export function StatusPill({ status, map }) {
  const item = map[status] ?? { label: status, tone: "border-stone-200 bg-stone-100 text-stone-600" };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${item.tone}`}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
      {item.label}
    </span>
  );
}

// Les formulaires de salle partagent le dialogue accessible de l'administration.
export function SalleModal({ title, onClose, children, busy = false }) {
  return (
    <Modal title={title} onClose={onClose} busy={busy} closeOnBackdrop>
      <div className="p-5 sm:p-6">{children}</div>
    </Modal>
  );
}
