// Gère la rotation des visuels de la page d’accueil.
import { useEffect, useState } from "react";
import { heading, panel } from "../clientStyles";

const SLIDE_DURATION = 5000;

// Le héros de l'accueil conserve le même texte ; seules les images changent.
export default function ClientHomeHeroSlider({
  title,
  accent,
  description,
  image,
  teamImage,
  children,
}) {
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [teamReady, setTeamReady] = useState(false);

  // Mettre le diaporama en pause au survol ; reprendre au départ de la souris.
  // Attendre aussi le chargement de l’image et respecter les préférences de mouvement.
  useEffect(() => {
    if (hovered || reduceMotion || !teamReady) return;
    const timer = window.setTimeout(() => {
      setActive((current) => (current + 1) % 2);
    }, SLIDE_DURATION);
    return () => window.clearTimeout(timer);
  }, [active, hovered, reduceMotion, teamReady]);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = (event) => {
      setReduceMotion(event.matches);
    };
    preference.addEventListener("change", handleChange);
    return () => preference.removeEventListener("change", handleChange);
  }, []);

  const asset = (file) =>
    `${import.meta.env.BASE_URL}images/client/${file}`;
  const showTeam = active === 1 && teamReady;

  return (
    <section
      className={`${panel} relative isolate flex flex-col overflow-hidden lg:min-h-[286px]`}
      onPointerEnter={(event) => {
        // Sur mobile, un toucher ne bloque pas le défilement automatique.
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
    >
      {/* Sur mobile les images ont leur propre espace : les quatre visages restent visibles. */}
      <div
        className="relative order-2 aspect-[2/1] overflow-hidden lg:absolute lg:inset-0 lg:-z-10 lg:aspect-auto"
      >
        <div
          aria-hidden={showTeam}
          className="absolute inset-0"
        >
          <img
            src={asset(image)}
            alt="Un burger et ses accompagnements"
            className="h-full w-full object-cover object-center"
            fetchPriority="high"
          />
          <div
            className="absolute inset-0 hidden bg-gradient-to-r from-client-surface via-client-surface/65 to-transparent lg:block"
          />
        </div>
        <div
          aria-hidden={!showTeam}
          className={`absolute inset-0 overflow-hidden bg-client-orange transition-opacity duration-700 motion-reduce:transition-none ${showTeam ? "opacity-100" : "opacity-0"}`}
        >
          <img
            src={asset(teamImage)}
            alt="Meet the founders & developers — Quatre passionnés qui donnent vie à Platelio."
            className="absolute bottom-0 right-0 h-full w-auto max-w-none"
            onLoad={() => setTeamReady(true)}
            onError={() => {
              // Si l'image manque, le burger reste affiché.
              setTeamReady(false);
              setActive(0);
            }}
          />
          {/* Le fond de gauche se fond dans le blanc, sans masquer les visages. */}
          <div
            className="absolute inset-0 hidden bg-gradient-to-r from-client-surface from-[15%] via-client-surface/85 via-[38%] to-transparent to-[58%] lg:block"
          />
        </div>
      </div>
      <div
        className="relative order-1 flex flex-col items-start justify-center gap-4 p-5 sm:p-8 lg:min-h-[286px] lg:w-[46%] lg:px-10 lg:py-7"
      >
        <div className="min-w-0">
          <h1 className={`${heading} lg:text-[clamp(2.5rem,4vw,4.1rem)]`}>
            {title}
            <span className="block text-client-primary">{accent}</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-client-muted sm:text-base">
            {description}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {children}
          {teamReady && (
            <div
              role="group"
              aria-label="Images de présentation"
              className="flex items-center gap-1"
            >
              {["Le menu", "L'équipe Platelio"].map((label, index) => (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  aria-pressed={active === index}
                  onClick={() => setActive(index)}
                  className="grid h-9 w-7 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-client-primary"
                >
                  <span
                    className={`h-2 rounded-full transition-all motion-reduce:transition-none ${active === index ? "w-5 bg-client-primary" : "w-2 bg-client-muted/50"}`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
