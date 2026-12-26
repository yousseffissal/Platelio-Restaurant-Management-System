import { Loader2 } from "lucide-react";
import { ErrorNotice, Modal } from "./AdminUI";
import { primaryButton, secondaryButton } from "../styles";

export default function ConfirmDialog({
  title,
  description,
  label,
  error,
  busy,
  onClose,
  onConfirm,
}) {
  return (
    <Modal title={title} onClose={onClose} busy={busy}>
      <div className="space-y-4 p-4 sm:space-y-5 sm:p-6">
        <p className="text-sm leading-relaxed text-platelio-muted">
          {description}
        </p>
        <ErrorNotice message={error} />
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            className={secondaryButton}
            disabled={busy}
            onClick={onClose}
          >
            Annuler
          </button>
          <button
            type="button"
            className={primaryButton}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy && <Loader2 size={17} className="animate-spin" />}
            {label}
          </button>
        </div>
      </div>
    </Modal>
  );
}
