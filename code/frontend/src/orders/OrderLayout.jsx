import { useLayoutEffect, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { panelStyle, secondaryButton } from "../dashboards/admin/styles";
import { panel as clientPanel, secondary as clientSecondary } from "../client/clientStyles";

/**
 * Deux panneaux autonomes sur grand écran ; une seule vue sur petit écran.
 * La logique métier, les requêtes, les filtres et les actions restent dans les pages.
 */
export default function OrderLayout({
  appearance = "staff",
  selectedId,
  onBack,
  heading,
  filters,
  listTitle = "Commandes",
  list,
  listNotice,
  listEmpty = false,
  detailEmpty = false,
  listKey,
  pagination,
  detailTitle = "Détail et suivi",
  detail,
}) {
  const staff = appearance === "staff";
  const selected = selectedId != null;
  const desktopQuery = staff ? "(min-width: 1280px)" : "(min-width: 1024px)";
  const desktopFlex = staff ? "xl:flex" : "lg:flex";
  const desktopHidden = staff ? "xl:hidden" : "lg:hidden";
  const panelClass = staff ? panelStyle : clientPanel;
  const border = staff ? "border-platelio-border" : "border-client-line";
  const focus = staff ? "focus-visible:outline-platelio-primary" : "focus-visible:outline-client-primary";
  const pane = `${panelClass} min-h-0 min-w-0 flex-col overflow-hidden`;
  const scroll = `min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-gutter:stable] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 ${focus}`;
  const root = useRef(null);
  const controls = useRef(null);
  const panes = useRef(null);
  const listBody = useRef(null);
  const detailBody = useRef(null);
  const listPosition = useRef(0);
  const previousSelection = useRef(selectedId);

  // Mesure l'espace disponible sous l'en-tête et les filtres, sans dépendre
  // d'une hauteur d'en-tête fixe. Le minimum garde les panneaux utilisables
  // sur les écrans très bas : seul le défilement de la page devient nécessaire.
  useLayoutEffect(() => {
    const element = panes.current;
    const measure = () => {
      const top = Math.max(0, element.getBoundingClientRect().top + window.scrollY);
      // Inclut le padding inférieur du cadre, pour que le bureau tienne
      // dans le viewport sans défilement extérieur inutile.
      const large = window.matchMedia("(min-width: 1024px)").matches;
      const medium = window.matchMedia("(min-width: 640px)").matches;
      const bottom = staff ? (large ? 56 : 40) : (large ? 32 : medium ? 28 : 20);
      const offset = Math.ceil(top + bottom);
      element.style.setProperty("--order-pane-offset", `${offset}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(controls.current);
    observer.observe(root.current.parentElement);
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, [staff, selected]);

  // Une nouvelle page ou un nouveau filtre repart du début de la liste.
  useLayoutEffect(() => {
    listPosition.current = 0;
    listBody.current.scrollTop = 0;
  }, [listKey]);

  // Un nouveau détail repart du haut ; le retour mobile restaure la liste.
  useLayoutEffect(() => {
    const previous = previousSelection.current;
    previousSelection.current = selectedId;
    detailBody.current.scrollTop = 0;
    if (previous === selectedId || window.matchMedia(desktopQuery).matches) return;
    if (!selected) listBody.current.scrollTop = listPosition.current;
    const target = selected ? detailBody.current : listBody.current;
    target.focus({ preventScroll: true });
    // Si la page a été défilée, rendre le début de la nouvelle vue accessible.
    const top = root.current.getBoundingClientRect().top;
    if (top < (staff ? 94 : 108) || top > window.innerHeight / 2) {
      root.current.scrollIntoView({ block: "start", behavior: "auto" });
    }
  }, [selectedId, selected, desktopQuery, staff]);

  return (
    <section ref={root} className="min-w-0 scroll-mt-28">
      <div
        ref={controls}
        className={`${selected ? `hidden ${desktopFlex}` : "flex"} min-w-0 flex-col gap-4 pb-4`}
      >
        {heading}
        {filters}
      </div>
      <div
        ref={panes}
        className={`grid min-w-0 grid-cols-1 grid-rows-[minmax(0,1fr)] gap-4 ${staff ? "xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]" : "lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)]"}`}
        style={{ height: "max(300px, calc(100dvh - var(--order-pane-offset, 240px)))" }}
      >
        <section
          className={`${pane} ${selected ? `hidden ${desktopFlex}` : "flex"}`}
          aria-label={listTitle}
        >
          <div className={`shrink-0 border-b ${border} px-4 py-3.5 sm:px-5`}>
            <h2 className="text-base font-bold tracking-tight">{listTitle}</h2>
          </div>
          <div
            ref={listBody}
            className={`${scroll} ${listEmpty ? "flex flex-col" : ""}`}
            role="region"
            aria-label={`Liste : ${listTitle}`}
            tabIndex={0}
            onScroll={(event) => {
              if (event.currentTarget.clientHeight) listPosition.current = event.currentTarget.scrollTop;
            }}
          >
            {listNotice && <div className="px-3 pt-3 sm:px-4">{listNotice}</div>}
            {list}
          </div>
          {pagination && <div className="shrink-0">{pagination}</div>}
        </section>
        <section
          className={`${pane} ${selected ? "flex" : `hidden ${desktopFlex}`}`}
          aria-label={detailTitle}
        >
          <div
            className={`flex shrink-0 flex-wrap items-center gap-3 border-b ${border} px-4 py-3.5 sm:px-5`}
          >
            {selected && (
              <button
                type="button"
                className={`${staff ? secondaryButton : clientSecondary} ${desktopHidden}`}
                onClick={onBack}
              >
                <ArrowLeft size={17} aria-hidden="true" /> Retour à la liste
              </button>
            )}
            <h2 className="text-base font-bold tracking-tight">{detailTitle}</h2>
          </div>
          <div
            ref={detailBody}
            className={`${scroll} ${detailEmpty ? "flex flex-col" : ""}`}
            role="region"
            aria-label={detailTitle}
            tabIndex={0}
          >
            {detail}
          </div>
        </section>
      </div>
    </section>
  );
}
