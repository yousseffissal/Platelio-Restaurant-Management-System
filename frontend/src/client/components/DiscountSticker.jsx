import { hasDiscount } from "../cart";

const percent = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

// Image transparente réutilisable : le texte reste dynamique et accessible.
export default function DiscountSticker({ product, className = "" }) {
  if (!hasDiscount(product)) return null;
  const value = percent.format(Number(product.remisePourcentage));
  return (
    <span
      className={`pointer-events-none   place-items-center absolute right-3 top-3 z-10
grid h-[60px] w-[60px]
-translate-y-1/2 translate-x-1/2
rotate-[15deg]
sm:h-[70px] sm:w-[70px] ${className}`}
      aria-label={`Remise de ${value} %`}
      role="img"
    >
      <img
        src="/images/client/discount-sticker.webp"
        alt=""
        draggable={false}
        className="absolute inset-0 h-full w-full select-none object-contain drop-shadow-md"
      />
      <span
        aria-hidden="true"
        className="relative flex flex-col items-center justify-center text-center font-black leading-none text-amber-950"
      >
        <span
          className={
            value.length > 3
              ? "text-[13px] sm:text-base"
              : "text-base sm:text-xl"
          }
        >
          −{value}%
        </span>
        <span className="mt-0.5 text-[6px] font-extrabold uppercase tracking-wide sm:text-[8px]">
          Remise
        </span>
      </span>
    </span>
  );
}
