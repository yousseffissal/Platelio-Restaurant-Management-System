import { useEffect, useRef } from "react";
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Loader2, X } from "lucide-react";
import { secondaryButton } from "../styles";

export function PageHeading({ title, description, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-platelio-dark sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-[#78646d]">{description}</p>}
      </div>
      {children}
    </div>
  );
}

export function Panel({ title, children, action }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-[#ecdeda] bg-white shadow-[0_3px_16px_rgba(56,29,42,0.035)]">
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f1e7e3] px-5 py-4">
          <h2 className="font-semibold text-platelio-dark">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Loading() {
  return <div role="status" className="flex items-center justify-center gap-3 px-5 py-14 text-sm text-[#78646d]"><Loader2 className="h-5 w-5 animate-spin text-platelio-primary" /> Chargement…</div>;
}

export function ErrorNotice({ message, retry }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <AlertCircle className="h-5 w-5 shrink-0" />
      <span className="min-w-0 flex-1">{message}</span>
      {retry && <button type="button" onClick={retry} className="font-semibold underline underline-offset-4">Réessayer</button>}
    </div>
  );
}

export function SuccessNotice({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div role="status" className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
      <CheckCircle2 className="h-5 w-5 shrink-0" />
      <span className="flex-1">{message}</span>
      <button type="button" aria-label="Fermer la notification" onClick={onDismiss}><X size={18} /></button>
    </div>
  );
}

export function Empty({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-col items-center px-5 py-14 text-center">
      {Icon && <div className="mb-4 rounded-2xl bg-platelio-cream/60 p-4 text-platelio-primary"><Icon size={25} /></div>}
      <p className="font-semibold">{title}</p>
      {description && <p className="mt-1 text-sm text-[#78646d]">{description}</p>}
    </div>
  );
}

export function Pagination({ data, onPage }) {
  if (!data) return null;
  const { page, taille, total, elements } = data;
  const pages = Math.max(1, Math.ceil(total / taille));
  const first = elements.length ? (page - 1) * taille + 1 : 0;
  const last = elements.length ? first + elements.length - 1 : 0;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f1e7e3] px-5 py-4">
      <p className="text-sm text-[#78646d]">{first}–{last} sur {total}</p>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Page précédente" className={secondaryButton} disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={17} /></button>
        <span className="min-w-16 text-center text-xs font-medium">{page} / {pages}</span>
        <button type="button" aria-label="Page suivante" className={secondaryButton} disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight size={17} /></button>
      </div>
    </div>
  );
}

export function Field({ label, children }) {
  return <label className="block space-y-1.5 text-sm font-medium text-platelio-dark"><span>{label}</span>{children}</label>;
}

export function StatusBadge({ active }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${active ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-stone-400"}`} />
      {active ? "Actif" : "Inactif"}
    </span>
  );
}

export function Modal({ title, children, onClose, busy = false, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby="admin-modal-title"
      className={`m-auto max-h-[92vh] w-[calc(100%_-_2rem)] overflow-y-auto rounded-2xl border-0 bg-white p-0 text-platelio-dark shadow-2xl backdrop:bg-platelio-dark/50 ${wide ? "max-w-2xl" : "max-w-lg"}`}
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
      <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#f1e7e3] bg-white px-6 py-4">
        <h2 id="admin-modal-title" className="text-lg font-bold">{title}</h2>
        <button type="button" aria-label="Fermer" disabled={busy} onClick={onClose} className="rounded-lg p-2 text-[#78646d] hover:bg-platelio-cream/50"><X size={20} /></button>
      </header>
      {children}
    </dialog>
  );
}
