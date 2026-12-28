import { useEffect, useRef, useState } from "react";
import { ImageOff, Maximize2, X } from "lucide-react";
import { productImageUrl } from "../../api/productImages";

// Photo principale : un clic ouvre la photo entière, sans demander de connexion.
export default function ClientProductImage({ product }) {
  const src = productImageUrl(product.imageUrl);
  const [failed, setFailed] = useState(null);
  const [open, setOpen] = useState(false);
  const available = Boolean(src) && failed !== src;

  return (
    <>
      <button
        type="button"
        aria-label={available ? `Agrandir la photo de ${product.nom}` : "Sans photo"}
        aria-haspopup={available ? "dialog" : undefined}
        disabled={!available}
        onClick={() => setOpen(true)}
        className="group relative grid h-full min-h-[230px] w-full place-items-center overflow-hidden bg-client-soft text-client-ink enabled:cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-client-primary disabled:cursor-default max-tablet:aspect-[1.25] tablet:min-h-[480px]"
      >
        {available ? (
          <>
            <img
              src={src}
              alt={product.nom}
              onError={() => setFailed(src)}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.035]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-client-line bg-client-surface/95 text-client-primary shadow-sm"
            >
              <Maximize2 size={19} />
            </span>
          </>
        ) : (
          <span className="grid place-items-center gap-1 p-3 text-xs text-client-muted">
            <ImageOff size={26} strokeWidth={1.4} />
            Sans photo
          </span>
        )}
      </button>
      {open && available && (
        <ProductImageLightbox
          src={src}
          name={product.nom}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function ProductImageLightbox({ src, name, onClose }) {
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);

  // Le dialogue natif garde le focus dans la fenêtre et bloque les interactions derrière.
  useEffect(() => {
    const dialog = ref.current;
    const body = document.body;
    const wasLocked = body.classList.contains("overflow-hidden");
    dialog.showModal();
    body.classList.add("overflow-hidden");
    return () => {
      dialog.close();
      if (!wasLocked) body.classList.remove("overflow-hidden");
    };
  }, []);

  function close() {
    // Fermer le dialogue avant de le retirer pour restituer le focus au bouton.
    ref.current?.close();
    onClose();
  }

  return (
    <dialog
      ref={ref}
      aria-label={`Photo — ${name}`}
      className="fixed inset-0 m-auto w-fit max-h-[calc(100dvh_-_1.5rem)] max-w-[calc(100%_-_1.5rem)] overflow-hidden rounded-2xl border border-client-line bg-client-surface p-2 text-client-ink shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm sm:max-w-[min(1100px,calc(100%_-_3rem))] sm:rounded-3xl sm:p-3"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        // Un clic sur l'arrière-plan ferme la fenêtre, mais pas un clic sur la photo.
        if (event.target !== event.currentTarget) return;
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
          close();
        }
      }}
    >
      <div className="mb-2 flex min-w-0 items-center justify-between gap-3 pl-2">
        <h2 className="min-w-0 truncate text-sm font-bold">{name}</h2>
        <button
          type="button"
          onClick={close}
          aria-label="Fermer la photo"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-client-line bg-client-surface text-client-ink transition hover:bg-client-soft hover:text-client-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-client-primary"
        >
          <X size={21} />
        </button>
      </div>
      {failed ? (
        <div
          className="grid min-h-40 min-w-0 place-items-center gap-2 rounded-xl bg-client-soft p-5 text-center text-sm text-client-muted"
        >
          <ImageOff size={30} />
          Impossible de charger la photo.
        </div>
      ) : (
        // object-contain : aucune partie de la photo n'est recadrée.
        <img
          src={src}
          alt={name}
          onError={() => setFailed(true)}
          className="mx-auto block h-auto max-h-[calc(100dvh_-_6rem)] w-auto max-w-full rounded-xl object-contain sm:rounded-2xl"
        />
      )}
    </dialog>
  );
}
