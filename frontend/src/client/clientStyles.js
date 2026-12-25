// Classes Tailwind partagées : aucun style CSS personnalisé.
export const container =
  "mx-auto w-[calc(100%-24px)] min-w-0 max-w-[1240px] sm:w-[calc(100%-40px)] lg:w-[calc(100%-64px)]";
export const page = container + " py-7 sm:py-10 lg:py-14";
export const heading =
  "break-words text-[clamp(2rem,5vw,4.1rem)] font-extrabold leading-[1.08] tracking-tight";
export const sectionTitle =
  "break-words text-xl font-extrabold tracking-tight sm:text-3xl";
export const muted = "text-client-muted";
export const panel =
  "min-w-0 rounded-3xl border border-client-line bg-client-surface shadow-client";
export const button =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-3 text-center text-sm font-bold leading-tight transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-client-primary disabled:cursor-not-allowed disabled:opacity-50";
export const primary =
  button + " bg-client-primary text-white hover:bg-client-primary-hover";
export const secondary =
  button +
  " border border-client-line bg-client-surface text-client-ink hover:border-client-line-hover hover:text-client-primary";
export const iconButton =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-client-line bg-client-surface text-client-ink transition hover:border-client-line-hover hover:bg-client-soft hover:text-client-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-client-primary disabled:opacity-50 disabled:cursor-not-allowed";
export const textLink =
  "inline-flex items-center gap-1.5 text-sm font-bold text-client-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-client-primary";
export const productGrid =
  "grid grid-cols-1 gap-x-8 gap-y-9 px-5 pt-4 xs:grid-cols-2 sm:gap-x-10 sm:gap-y-10 sm:px-5 lg:grid-cols-3 xl:grid-cols-4";
export const smallBadge =
  "inline-flex max-w-full items-center gap-1 rounded-full bg-client-soft px-2.5 py-1 text-xs font-semibold text-client-primary";
export const field =
  "min-h-[50px] w-full min-w-0 rounded-2xl border border-client-line bg-client-surface px-3.5 py-3 text-base font-normal text-client-ink outline-none transition placeholder:text-client-placeholder focus:border-client-primary focus:ring-2 focus:ring-client-primary/20";
export const label = "flex min-w-0 flex-col gap-1.5 text-sm font-bold";
export const toast =
  "fixed z-50 flex w-[calc(100%-24px)] max-w-[430px] items-center gap-3 rounded-2xl border border-client-line-hover bg-client-surface p-3 text-sm text-client-ink shadow-client right-3 sm:right-6";
export const accentIcon =
  "grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-client-gold-soft text-client-primary";
