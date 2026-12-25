// Utilitaires communs aux pages et formulaires de l'administration.
const button =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold leading-tight transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-platelio-primary disabled:cursor-not-allowed disabled:opacity-50";

export const primaryButton =
  button + " bg-platelio-primary text-white shadow-sm hover:bg-platelio-primary-hover";
export const secondaryButton =
  button + " border border-platelio-border-strong bg-white text-platelio-dark hover:border-platelio-peach hover:bg-platelio-accent-soft hover:text-platelio-primary";
export const inputStyle =
  "min-h-11 w-full min-w-0 rounded-xl border border-platelio-input bg-white px-3.5 py-2.5 text-sm text-platelio-dark outline-none transition placeholder:text-platelio-muted-light hover:border-platelio-muted-border focus:border-platelio-accent focus:ring-2 focus:ring-platelio-accent/20 disabled:cursor-not-allowed disabled:bg-platelio-surface-muted";
export const tableHead =
  "whitespace-nowrap px-4 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-platelio-muted sm:px-5";
export const tableCell = "px-4 py-4 text-sm sm:px-5";
export const iconButton =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-platelio-border-strong bg-white text-platelio-dark transition hover:border-platelio-peach hover:bg-platelio-accent-soft hover:text-platelio-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-platelio-primary disabled:opacity-50";
export const panelStyle =
  "min-w-0 overflow-hidden rounded-[24px] border border-platelio-panel bg-white shadow-admin";
