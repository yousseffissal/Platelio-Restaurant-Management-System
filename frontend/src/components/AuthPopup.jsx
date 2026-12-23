import { useEffect } from "react";
import { AlertCircle, CheckCircle2, Info, Loader2, LogOut, X } from "lucide-react";
import Modal from "./Modal";

const primaryButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-platelio-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a3291b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-platelio-primary disabled:opacity-50";
const secondaryButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#e7d9d4] bg-white px-4 py-2.5 text-sm font-semibold text-platelio-dark transition hover:bg-platelio-cream/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-platelio-primary disabled:opacity-40";

const variants = {
    success: {
        Icon: CheckCircle2,
        colors: "border-emerald-200 bg-emerald-50 text-emerald-800",
    },
    error: {
        Icon: AlertCircle,
        colors: "border-red-200 bg-red-50 text-red-800",
    },
    info: {
        Icon: Info,
        colors: "border-platelio-peach bg-platelio-cream text-platelio-dark",
    },
};

export function AuthToast({ notice, onDismiss, onRetry, busy = false }) {
    const { kind, title, message } = notice;
    const { Icon, colors } = variants[kind] || variants.info;

    useEffect(() => {
        // Les erreurs restent visibles pour permettre une correction.
        if (kind === "error") return;
        const timer = window.setTimeout(onDismiss, 5000);
        return () => window.clearTimeout(timer);
    }, [notice, kind, onDismiss]);

    return (
        <div className="pointer-events-none fixed inset-x-4 top-4 z-[70] flex justify-end sm:inset-x-6 sm:top-6">
            <div
                role={kind === "error" ? "alert" : "status"}
                className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border p-4 text-sm shadow-lg ${colors}`}
            >
                <Icon size={21} className="mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                    <p className="font-semibold">{title}</p>
                    {message && <p className="mt-1 break-words leading-relaxed">{message}</p>}
                    {onRetry && (
                        <button type="button" className="mt-2 font-semibold underline underline-offset-4 disabled:opacity-50" onClick={onRetry} disabled={busy}>
                            Réessayer
                        </button>
                    )}
                </div>
                <button type="button" aria-label="Fermer la notification" onClick={onDismiss} className="shrink-0 rounded-md p-0.5 hover:bg-black/5 focus-visible:outline focus-visible:outline-2">
                    <X size={18} />
                </button>
            </div>
        </div>
    );
}

export function LogoutDialog({ busy, error, onClose, onConfirm }) {
    return (
        <Modal title="Déconnexion" onClose={onClose} busy={busy}>
            <div className="space-y-5 p-6">
                <div className="flex items-start gap-4">
                    <div className="shrink-0 rounded-2xl bg-platelio-cream p-3 text-platelio-primary">
                        <LogOut size={24} />
                    </div>
                    <div>
                        <p className="font-semibold text-platelio-dark">Souhaitez-vous vous déconnecter ?</p>
                        <p className="mt-1 text-sm leading-relaxed text-[#78646d]">
                            Votre session actuelle sera terminée. Vos autres sessions resteront actives.
                        </p>
                    </div>
                </div>
                {error && (
                    <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                        <AlertCircle size={19} className="shrink-0" />
                        <span>{error}</span>
                    </div>
                )}
                <div className="flex flex-wrap justify-end gap-3">
                    <button type="button" className={secondaryButton} disabled={busy} onClick={onClose}>Annuler</button>
                    <button type="button" className={primaryButton} disabled={busy} onClick={onConfirm}>
                        {busy && <Loader2 size={17} className="animate-spin" />}
                        {busy ? "Déconnexion…" : "Se déconnecter"}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
