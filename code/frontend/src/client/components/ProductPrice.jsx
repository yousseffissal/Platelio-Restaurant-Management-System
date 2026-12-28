import { bestOffer, eligibleOffer, formatPrice } from "../cart";

// Carte : prix annoncé et condition. Panier/détail : prix réellement applicable.
export default function ProductPrice({
  product,
  quantity = 1,
  advertised = false,
  className = "",
  oldClassName = "text-xs",
}) {
  const offer = advertised
    ? bestOffer(product)
    : eligibleOffer(product, quantity);
  return (
    <span className="inline-flex min-w-0 flex-col items-start gap-0.5">
      <span className="inline-flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
        {offer && (
          <del
            className={`whitespace-nowrap font-medium text-client-muted ${oldClassName}`}
          >
            {formatPrice(product.prixUnitaire)}
          </del>
        )}
        <strong
          className={`whitespace-nowrap font-extrabold text-client-primary ${className}`}
        >
          {formatPrice(offer?.prixRemise ?? product.prixUnitaire)}
        </strong>
      </span>
    </span>
  );
}
