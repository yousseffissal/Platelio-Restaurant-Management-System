import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

export default function Modal({
  title,
  children,
  onClose,
  busy = false,
  wide = false,
  scrollKey,
  appearance = "default",
  closeOnBackdrop = false,
}) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => { if (ref.current) ref.current.scrollTop = 0; }, [scrollKey]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={`m-auto w-[calc(100%_-_2rem)] overflow-y-auto border-0 bg-white p-0 text-platelio-dark shadow-2xl ${appearance === "admin" ? "!m-auto fixed inset-0 max-h-[calc(100dvh-2rem)] rounded-[26px] backdrop:bg-black/35 backdrop:backdrop-blur-sm" : "max-h-[92vh] rounded-2xl backdrop:bg-platelio-dark/50"} ${wide === "xl" ? "max-w-5xl" : wide ? "max-w-2xl" : "max-w-lg"}`}
      onClick={(event) => {
        if (!closeOnBackdrop || busy || event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) onClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <header
        className={`sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-platelio-border bg-white py-4 ${appearance === "admin" ? "px-4 sm:px-6" : "px-6"}`}
      >
        <h2 id={titleId} className="text-lg font-bold">
          {title}
        </h2>
        <button
          type="button"
          aria-label="Fermer"
          disabled={busy}
          onClick={onClose}
          className="rounded-lg p-2 text-platelio-muted hover:bg-platelio-cream/50"
        >
          <X size={20} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
