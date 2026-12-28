import { Modal } from "../../admin/components/AdminUI";
import { panelStyle } from "../../admin/styles";

export function CountCard({ label, value, icon: Icon, tone }) {
  return (
    <div className={`${panelStyle} flex items-center gap-3 p-4 sm:p-5`}>
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tone}`}>
        <Icon size={23} />
      </span>
      <div>
        <p className="text-xs font-semibold text-platelio-muted">{label}</p>
        <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">
          {value}
        </p>
      </div>
    </div>
  );
}

export function StatusPill({ status, map }) {
  const item = map[status] ?? { label: status, tone: "border-stone-200 bg-stone-100 text-stone-600" };
  return <span
    className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${item.tone}`}
  >
    {item.label}
  </span>;
}

export function Segmented({ value, onChange, options, label }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex max-w-full flex-wrap rounded-xl border border-platelio-border-strong bg-white p-1"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${value === o.value ? "bg-platelio-primary text-white" : "text-platelio-muted hover:bg-platelio-background"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function CuisineModal({ title, onClose, busy = false, children }) {
  return (
    <Modal title={title} onClose={onClose} busy={busy} closeOnBackdrop>
      <div className="p-4 sm:p-6">{children}</div>
    </Modal>
  );
}
