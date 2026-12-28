import {
  AlertCircle,
  ArrowLeft,
  LoaderCircle,
  Utensils,
  ImageOff,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";
import { productImageUrl } from "../../api/productImages";
import { CLIENT_ROUTES as R } from "../../routers/router";
import { secondary, textLink, accentIcon } from "../clientStyles";

const stateBox = (contained) => `flex min-h-[180px] flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-client-muted ${contained ? "h-full" : "rounded-3xl border border-dashed border-client-line-hover bg-client-surface"}`;
export function LoadingState({ text = "Chargement du menu…", contained = false }) {
  return (
    <div className={stateBox(contained)} role="status">
      <LoaderCircle className="animate-spin text-client-primary" size={26} />
      <span>{text}</span>
    </div>
  );
}
export function ErrorState({ message, onRetry, contained = false }) {
  return (
    <div className={stateBox(contained)} role="alert">
      <AlertCircle className="text-client-error" size={26} />
      <p className="max-w-lg break-words">{message}</p>
      {onRetry && (
        <button type="button" className={secondary} onClick={onRetry}>
          Réessayer
        </button>
      )}
    </div>
  );
}
export function EmptyState({ title, description, children, icon: Icon = Utensils, contained = false }) {
  return (
    <div className={stateBox(contained)}>
      <span className={accentIcon}>
        <Icon size={26} />
      </span>
      <h2 className="text-xl font-bold text-client-ink">{title}</h2>
      <p className="max-w-lg text-sm">{description}</p>
      {children}
    </div>
  );
}
export function FoodImage({ product, className = "" }) {
  const [failed, setFailed] = useState(null);
  const src = productImageUrl(product?.imageUrl);
  return (
    <div
      className={`relative grid min-h-0 min-w-0 place-items-center overflow-hidden bg-client-soft ${className}`}
    >
      {src && failed !== src ? (
        <img
          src={src}
          alt={product.nom}
          onError={() => setFailed(src)}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.035]"
        />
      ) : (
        <div className="grid place-items-center gap-1 p-3 text-center text-xs text-client-muted">
          <ImageOff size={26} strokeWidth={1.4} />
          <span>Sans photo</span>
        </div>
      )}
    </div>
  );
}
export function BackToMenu() {
  return (
    <Link to={R.MENU} className={textLink}>
      <ArrowLeft size={17} /> Retour au menu
    </Link>
  );
}
