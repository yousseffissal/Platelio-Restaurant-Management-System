import { BadgePercent } from "lucide-react";
import { eligibleOffer, nextOffer, formatPrice } from "../cart";

// Le prix et le seuil suivent la quantité sélectionnée.
export default function PromotionHint({ product, quantity }) {
  const applied = eligibleOffer(product, quantity);
  const next = nextOffer(product, quantity);
  if (!applied && !next) return null;
  const missing = next ? next.quantiteMin - quantity : 0;
  return (
    <div className="grid min-w-0 gap-1.5 text-xs" aria-live="polite">
      {applied && (
        <p
          className="flex items-start gap-1.5 rounded-xl bg-client-gold-soft px-2.5 py-2 font-bold text-client-ink"
        >
          <BadgePercent size={16} className="shrink-0" />
          <span>−{applied.pourcentage}% appliqués sur toutes les unités.</span>
        </p>
      )}
      {next && (
        <div className="grid gap-1.5 rounded-xl border border-client-line bg-client-soft/50 p-2.5">
          <p className="font-bold text-client-primary">
            Encore {missing} unité{missing > 1 ? "s" : ""} pour obtenir −{next.pourcentage}% !
          </p>
          <p className="text-client-muted">
            Dès {next.quantiteMin} unités : {formatPrice(next.prixRemise)} / unité.
          </p>
          <progress
            aria-label="Progression vers la remise"
            value={Math.min(quantity, next.quantiteMin)}
            max={next.quantiteMin}
            className="h-2 w-full overflow-hidden rounded-full accent-client-orange"
          />
        </div>
      )}
    </div>
  );
}
