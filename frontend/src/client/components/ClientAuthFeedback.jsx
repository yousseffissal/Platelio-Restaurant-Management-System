import { useEffect, useRef, useId } from "react";
import {
  X,
  LogOut,
  Info,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";
import {
  toast,
  accentIcon,
  iconButton,
  primary,
  secondary,
} from "../clientStyles";

export function ClientAuthToast({ notice, onDismiss }) {
  useEffect(() => {
    if (notice.kind === "error") return;
    const timer = setTimeout(onDismiss, 5000);
    return () => clearTimeout(timer);
  }, [notice, onDismiss]);
  const Icon =
    notice.kind === "success"
      ? CheckCircle2
      : notice.kind === "error"
        ? AlertCircle
        : Info;
  return (
    <div
      className={`${toast} top-24`}
      role={notice.kind === "error" ? "alert" : "status"}
    >
      <span className={accentIcon}>
        <Icon size={22} />
      </span>
      <div className="min-w-0 flex-1 break-words">
        <strong>{notice.title}</strong>
        {notice.message && <p className="text-client-muted">{notice.message}</p>}
      </div>
      <button
        type="button"
        className={iconButton}
        aria-label="Fermer la notification"
        onClick={onDismiss}
      >
        <X size={18} />
      </button>
    </div>
  );
}
export function ClientLogoutDialog({ busy, error, onConfirm, onClose }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className="relative m-auto w-[calc(100%-32px)] max-w-md rounded-3xl border border-client-line bg-client-surface p-6 text-client-ink shadow-xl backdrop:bg-black/25 backdrop:backdrop-blur-sm"
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <button
        className={`${iconButton} absolute right-3 top-3`}
        type="button"
        disabled={busy}
        onClick={onClose}
        aria-label="Fermer"
      >
        <X size={21} />
      </button>
      <span className={accentIcon}>
        <LogOut size={26} />
      </span>
      <h2 id={id} className="mb-2 mt-4 text-2xl font-extrabold">
        Se déconnecter ?
      </h2>
      <p className="text-sm leading-relaxed text-client-muted">
        Votre session actuelle sera terminée et votre panier sera vidé.
        Vos favoris et vos évaluations restent enregistrés dans votre compte.
      </p>
      {error && (
        <div
          className="mt-3 rounded-2xl bg-client-error-soft p-3 text-sm text-client-error"
          role="alert"
        >
          {error}
        </div>
      )}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button
          className={secondary}
          type="button"
          disabled={busy}
          onClick={onClose}
        >
          Annuler
        </button>
        <button
          className={primary}
          type="button"
          disabled={busy}
          onClick={onConfirm}
        >
          {busy && <LoaderCircle size={18} className="animate-spin" />}
          {busy ? "Déconnexion…" : "Se déconnecter"}
        </button>
      </div>
    </dialog>
  );
}
