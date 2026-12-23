import { useState } from "react";
import { ImageOff } from "lucide-react";
import { productImageUrl } from "../../../api/productImages";

export default function ProductPhoto({ path, name, className = "" }) {
  const [failedPath, setFailedPath] = useState(null);
  const src = productImageUrl(path);
  return (
    <div
      className={`flex items-center justify-center overflow-hidden bg-platelio-cream/50 ${className}`}
    >
      {src && failedPath !== src ? (
        <img
          src={src}
          alt={name}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setFailedPath(src)}
        />
      ) : (
        <div className="flex flex-col items-center gap-1.5 text-platelio-muted-warm">
          <ImageOff size={25} strokeWidth={1.5} />
          <span className="text-xs">
            {src ? "Image indisponible" : "Sans photo"}
          </span>
        </div>
      )}
    </div>
  );
}
