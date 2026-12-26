import { Minus, Plus } from "lucide-react";
import { MAX_QUANTITY } from "../cart";

const control =
  "grid h-9 w-9 place-items-center rounded-full bg-client-soft text-client-primary hover:bg-client-peach transition disabled:cursor-not-allowed disabled:opacity-40";
export default function QuantityControl({
  quantity,
  onChange,
  label = "Quantité",
}) {
  return (
    <div
      className="inline-flex shrink-0 items-center rounded-full border border-client-line bg-client-surface p-1"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        className={control}
        aria-label="Diminuer la quantité"
        disabled={quantity <= 1}
        onClick={() => onChange(quantity - 1)}
      >
        <Minus size={17} />
      </button>
      <output
        className="min-w-8 text-center font-bold tabular-nums"
        aria-live="polite"
      >
        {quantity}
      </output>
      <button
        type="button"
        className={control}
        aria-label="Augmenter la quantité"
        disabled={quantity >= MAX_QUANTITY}
        onClick={() => onChange(quantity + 1)}
      >
        <Plus size={17} />
      </button>
    </div>
  );
}
