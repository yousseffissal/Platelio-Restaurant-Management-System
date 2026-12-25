import { effectivePrice, formatPrice, hasDiscount } from "../cart";

// Le serveur calcule le prix final ; on ne recalcule pas la remise dans le panier.
export default function ProductPrice({ product, className = "", oldClassName = "text-xs" }) {
  const discounted = hasDiscount(product);
  return (
    <span className="inline-flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
      {discounted && (
        <del className={`whitespace-nowrap font-medium text-client-muted ${oldClassName}`}>
          {formatPrice(product.prixUnitaire)}
        </del>
      )}
      <strong className={`whitespace-nowrap font-extrabold text-client-primary ${className}`}>
        {formatPrice(effectivePrice(product))}
      </strong>
    </span>
  );
}
