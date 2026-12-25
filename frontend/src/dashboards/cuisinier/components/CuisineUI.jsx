import { useEffect } from "react";
import { X } from "lucide-react";

export function CountCard({ label, value, icon: Icon, tone }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-[#ecdeda] bg-white p-4 sm:p-5">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={23} /></span>
      <div><p className="text-xs font-medium text-[#78646d]">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p></div>
    </div>
  );
}

export function StatusPill({ status, map }) {
  const item = map[status] ?? { label: status, tone: "border-stone-200 bg-stone-100 text-stone-600" };
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${item.tone}`}>{item.label}</span>;
}

export function Segmented({ value, onChange, options, label }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-xl border border-[#ecdeda] bg-white p-1">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${value === o.value ? "bg-platelio-primary text-white" : "text-[#78646d] hover:bg-platelio-background"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function CuisineModal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={title}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-2xl border border-[#ecdeda] bg-white p-5 shadow-xl sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-lg p-1.5 text-[#78646d] hover:bg-platelio-background"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
