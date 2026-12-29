import {
  ArrowRight,
  ChefHat,
  GraduationCap,
  HeartHandshake,
  Utensils,
} from "lucide-react";
import { Link } from "react-router-dom";
import BrandLogo from "../../components/BrandLogo";
import { CLIENT_ROUTES as R } from "../../routers/router";
import { container, panel, primary, sectionTitle } from "../clientStyles";

const members = [
  {
    name: "Youssef Fissal",
    image: "youssef.png",
  },
  {
    name: "Hamza Rafik",
    image: "hamza.png",
  },
  {
    name: "Yassin Makil",
    image: "yassin.png",
  },
  {
    name: "Oussama Ait Mendil",
    image: "oussama.png",
  },
];

const commitments = [
  {
    Icon: Utensils,
    title: "La simplicité côté client",
    description:
      "Une carte facile à parcourir, des commandes personnalisables et un suivi clair.",
  },
  {
    Icon: ChefHat,
    title: "La coordination côté restaurant",
    description:
      "Des espaces de travail connectés pour la salle, la cuisine, la caisse et la livraison.",
  },
  {
    Icon: HeartHandshake,
    title: "Une expérience humaine",
    description:
      "Une technologie pensée pour faciliter les échanges et laisser plus de place aux bons moments.",
  },
];

const clientImage = (file) =>
  `${import.meta.env.BASE_URL}images/client/${file}`;
const teamImage = clientImage("Founders-whithout-text.png");
const FSTSImage = clientImage("FSTS.png");

const institutions = [
  {
    name: "Faculté des Sciences et Techniques de Settat",
    file: "fst-settat-logo.png",
    width: 1254,
    height: 1254,
  },
  {
    name: "Université Hassan 1er",
    file: "universite-hassan-1-logo.png",
    width: 343,
    height: 343,
  },
];

export default function ClientTeam() {
  return (
    <div
      className={`${container} space-y-10 py-7 sm:space-y-14 sm:py-10 lg:py-14`}
    >
      <section
        aria-labelledby="team-title"
        className={`${panel} relative isolate overflow-hidden flex flex-col items-center px-6 py-10 text-center sm:px-10 sm:py-14`}
      >
        {/* Image de fond */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-20 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${FSTSImage})` }}
        />

        {/* Superposition blanche */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-white/65"
        />

        <span className="mb-4 inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-client-primary">
          <span
            aria-hidden="true"
            className="h-1.5 w-6 rounded-full bg-client-orange"
          />
          Notre équipe
        </span>

        <h1
          id="team-title"
          className="text-[clamp(2rem,5vw,3.5rem)] font-extrabold leading-tight tracking-tight"
        >
          Quatre passionnés.
          <span className="block text-client-primary">Une même ambition.</span>
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-relaxed font-bold text-client-muted sm:text-lg">
          Derrière Platelio, une équipe de quatre développeurs réunis par une
          idée : rendre la gestion d’un restaurant plus simple et l’expérience
          de ses clients plus fluide.
        </p>

        <a
          href="#fondateurs"
          className="mt-6 inline-flex items-center gap-2 text-sm font-extrabold text-client-primary hover:underline"
        >
          Rencontrer l’équipe
          <ArrowRight size={18} aria-hidden="true" />
        </a>
      </section>

      <section
        id="fondateurs"
        aria-labelledby="founders-title"
        className="scroll-mt-28"
      >
        <div className="mb-5 flex flex-col gap-2 sm:mb-7">
          <h2 id="founders-title" className={sectionTitle}>
            Les fondateurs de{" "}
            <span className="text-client-primary">Platelio.</span>
          </h2>

          <p className="text-sm leading-relaxed text-client-muted sm:text-base">
            Quatre membres, une vision commune et un projet construit ensemble.
          </p>
        </div>

        <ul className="grid grid-cols-1 gap-4 xs:grid-cols-2 lg:grid-cols-4">
          {members.map(({ name, image }) => (
            <li
              key={name}
              className={`${panel} group flex flex-col items-center gap-4 p-6 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lg`}
            >
              <div className="rounded-full bg-gradient-to-br from-client-yellow to-client-primary p-[3px]">
                <div className="h-28 w-28 overflow-hidden rounded-full border-4 border-white bg-client-soft sm:h-32 sm:w-32">
                  <img
                    src={`${import.meta.env.BASE_URL}images/client/team/${image}`}
                    alt={name}
                    className="h-full w-full rounded-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
              </div>

              <div>
                <h3 className="text-lg font-extrabold">{name}</h3>

                <p className="mt-1 text-sm font-medium text-client-primary">
                  Co-fondateur & Développeur
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section
        aria-labelledby="vision-title"
        className={`${panel} grid overflow-hidden lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]`}
      >
        <div className="flex flex-col justify-center bg-client-soft p-6 sm:p-9 lg:p-10">
          <h2
            id="vision-title"
            className="text-2xl font-extrabold leading-tight tracking-tight sm:text-[2rem]"
          >
            Une idée qui prend vie,
            <span className="mt-1 block text-client-primary">
              autour de la table.
            </span>
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-client-muted">
            Platelio rapproche le monde de la restauration et celui du
            développement logiciel.
          </p>
          <p className="mt-3 max-w-md text-base leading-relaxed text-client-muted">
            Notre objectif est de réunir, dans une même plateforme, les besoins
            des clients et le travail quotidien des équipes du restaurant.
          </p>
        </div>
        <div className="divide-y divide-client-line px-5 py-2 sm:px-8 lg:px-10">
          {commitments.map(({ Icon, title, description }) => (
            <article
              key={title}
              className="flex items-start gap-4 py-5 sm:py-6"
            >
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-client-gold-soft text-client-primary">
                <Icon size={23} strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="font-extrabold sm:text-lg">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-client-muted sm:text-base">
                  {description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="academic-title"
        className={`${panel} overflow-hidden`}
      >
        <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:gap-10 lg:p-10">
          <div className="min-w-0">
            <h2
              id="academic-title"
              className={`${sectionTitle} flex items-center gap-5`}
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-client-soft text-client-primary">
                <GraduationCap size={26} strokeWidth={1.8} aria-hidden="true" />
              </span>

              <span>
                Notre parcours{" "}
                <span className="text-client-primary">académique.</span>
              </span>
            </h2>
            <p className="mt-3 text-base leading-relaxed text-client-muted">
              Platelio a été réalisé à la Faculté des Sciences et Techniques de
              Settat, rattachée à l’Université Hassan 1er, dans le cadre du
              module de Java avancé. Ce projet met en pratique les connaissances
              acquises en développement logiciel à travers une application de
              gestion de restaurant. Il témoigne également de notre capacité à
              concevoir une solution moderne, fonctionnelle et adaptée aux
              besoins réels du secteur de la restauration, grâce à un travail
              collaboratif.
            </p>
            <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-client-soft px-4 py-3">
                <dt className="text-xs font-semibold text-client-muted">
                  Encadrement pédagogique
                </dt>
                <dd className="mt-1 font-extrabold">Pr. Said El Kafhali</dd>
              </div>
              <div className="rounded-2xl bg-client-soft px-4 py-3">
                <dt className="text-xs font-semibold text-client-muted">
                  Année universitaire
                </dt>
                <dd className="mt-1 font-extrabold">2026–2027</dd>
              </div>
            </dl>
          </div>
          <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4">
            {institutions.map(({ name, file, width, height }) => (
              <figure
                key={file}
                className="flex min-w-0 flex-col items-center justify-between gap-3 rounded-2xl border border-client-line bg-white px-2 py-4 sm:px-5 sm:py-6"
              >
                <img
                  src={clientImage(file)}
                  alt={name}
                  width={width}
                  height={height}
                  className="h-24 w-full max-w-[150px] object-contain sm:h-32"
                  loading="lazy"
                />
                <figcaption className="text-center text-xs font-bold leading-snug text-client-ink sm:text-sm">
                  {name}
                </figcaption>
              </figure>
            ))}
            <figure className="col-span-2 flex min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border border-client-line bg-white px-5 py-5">
              <BrandLogo
                variant="full-dark"
                className="h-auto w-40 max-w-full sm:w-48"
              />
              <figcaption className="text-center text-xs font-semibold text-client-muted sm:text-sm">
                Notre projet de gestion de restaurant
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="flex flex-col items-start justify-between gap-5 rounded-3xl border border-client-line bg-white p-6 shadow-client sm:flex-row sm:items-center sm:p-8 lg:px-10">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">
            À vous de goûter à{" "}
            <span className="text-client-primary">Platelio.</span>
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-client-muted">
            Découvrez la carte et composez votre prochaine commande.
          </p>
        </div>
        <Link to={R.MENU} className={`${primary} shrink-0`}>
          Découvrir le menu <ArrowRight size={19} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
