import { heading, panel } from "../clientStyles";

// Une bannière commune pour l'accueil et le menu, avec les mêmes dimensions.
export default function ClientHeroBanner({
  title,
  accent,
  description,
  image,
  children,
}) {
  return (
    <div
      className={`${panel} relative isolate flex min-h-[320px] flex-col justify-center gap-5 overflow-hidden p-5 sm:min-h-[310px] sm:p-10 tablet:min-h-[260px] tablet:flex-row tablet:items-end tablet:justify-between tablet:py-7`}
    >
      {/* La photo reste discrète sur mobile pour préserver la lisibilité. */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
      >
        <img
          src={`${import.meta.env.BASE_URL}images/client/${image}`}
          alt=""
          className="h-full w-full object-cover object-center opacity-20 tablet:opacity-100"
          fetchPriority="high"
        />
        <div
          className="absolute inset-0 hidden bg-gradient-to-r from-client-surface via-client-surface/65 to-transparent tablet:block"
        />
      </div>
      <div className="min-w-0 flex-1">
        <h1 className={heading}>
          {title}
          <span className="block text-client-primary">{accent}</span>
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-client-muted sm:text-base">
          {description}
        </p>
      </div>
      <div
        className="w-full min-w-0 tablet:flex tablet:w-[34%] tablet:max-w-sm tablet:shrink-0 tablet:justify-end"
      >
        {children}
      </div>
    </div>
  );
}
