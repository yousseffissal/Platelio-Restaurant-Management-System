const staffPalette = {
  dark: "#381D2A",
  primary: "#C03221",
  "primary-hover": "#A3291B",
  accent: "#FF6B26",
  peach: "#FFB997",
  cream: "#FFE6C8",
  background: "#FFFAF5",
  muted: "#78646D",
  "muted-light": "#9E8C91",
  border: "#F1E7E3",
  "border-strong": "#E7D9D4",
  input: "#E4D8D3",
  subtle: "#FAF6F3",
  "surface-muted": "#F7F3F1",
  panel: "#ECDEDA",
  separator: "#ECDFDA",
  blush: "#F4ECEF",
  "accent-soft": "#FFF0E7",
  "accent-text": "#B64921",
  "muted-warm": "#997C70",
  "muted-border": "#B9A9A9",
  "primary-dark": "#A52A1C",
  rule: "#EADEDA",
  "rule-soft": "#E9DDD9",
};

// Palette dédiée à l'administration : modifier ces valeurs pour changer le thème.
const adminPalette = {
  dark: "#242421",
  primary: "#D34212",
  "primary-hover": "#B8340D",
  accent: "#FF7400",
  peach: "#FFD0AA",
  cream: "#FFF0E1",
  background: "#F8F8F6",
  muted: "#686762",
  "muted-light": "#807E79",
  border: "#ECEBE7",
  "border-strong": "#E0DFD9",
  input: "#E3E2DE",
  subtle: "#F8F8F6",
  "surface-muted": "#F4F4F1",
  panel: "#E9E8E3",
  separator: "#E9E8E3",
  blush: "#FFF4E8",
  "accent-soft": "#FFF1E5",
  "accent-text": "#A83B0C",
  "muted-warm": "#84766A",
  "muted-border": "#96948F",
  "primary-dark": "#B8340D",
  rule: "#E9E8E3",
  "rule-soft": "#E9E8E3",
  yellow: "#FFC100",
  "gold-soft": "#FFF6D7",
};

const rgb = (hex) => hex.slice(1).match(/.{2}/g)
  .map((part) => parseInt(part, 16)).join(" ");

const staffColors = Object.fromEntries(
  Object.entries({ ...adminPalette, ...staffPalette }).map(([name, hex]) => [
    name, `rgb(var(--platelio-${name}, ${rgb(hex)}) / <alpha-value>)`,
  ]),
);

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      // Toutes les couleurs de marque sont réunies ici.
      colors: {
        platelio: staffColors,
        client: {
          primary: "#DC2D16",
          "primary-hover": "#C62813",
          red: "#FF0000",
          orange: "#FF7400",
          yellow: "#FFC100",
          ink: "#292929",
          muted: "#66635F",
          placeholder: "#78736E",
          surface: "#FFFFFF",
          background: "#FFFFFF",
          line: "#EEE7E0",
          "line-hover": "#FFC493",
          soft: "#FFF3E9",
          peach: "#FFEAD8",
          "gold-soft": "#FFF7D5",
          green: "#26734B",
          "success-soft": "#EAF6EE",
          error: "#C62813",
          "error-soft": "#FFF0EC",
          warning: "#86500A",
        },
        // Les catégories ont leurs propres accents, indépendamment du thème.
        food: {
          salad: "#21804F",
          "salad-bg": "#E7F7ED",
          main: "#B54816",
          "main-bg": "#FFF0DF",
          dessert: "#AC3675",
          "dessert-bg": "#FCE8F3",
          drink: "#15769B",
          "drink-bg": "#E6F6FC",
          side: "#926207",
          "side-bg": "#FFF4CF",
          other: "#7357AD",
          "other-bg": "#F2ECFC",
        },
      },
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
      spacing: {
        13: "3.25rem",
        30: "7.5rem",
        100: "25rem",
        110: "27.5rem",
        120: "30rem",
      },
      opacity: { 15: "0.15" },
      screens: { xs: "400px", tablet: "861px" },
      boxShadow: {
        client: "0 9px 28px rgba(40,35,28,.07)",
        admin: "0 3px 5px rgba(36,36,33,.025), 0 10px 28px rgba(36,36,33,.04)",
        "admin-hover": "0 7px 30px rgba(36,36,33,.085)",
        header: "0 4px 20px rgba(41,41,41,.08)",
      },
      backgroundImage: {
        // Le motif n'est utilisé que derrière le contenu, jamais dans les cartes.
        "food-pattern":
          'linear-gradient(#ffffffe5,#ffffffe5),url("/images/client/food-pattern.webp")',
      },
      backgroundSize: { pattern: "auto, 620px" },
    },
  },
  plugins: [
    // Les mêmes utilitaires Tailwind gardent la palette historique hors de .theme-admin.
    ({ addBase }) => addBase({
      ".theme-admin": Object.fromEntries(
        Object.entries(adminPalette).map(([name, hex]) => [
          `--platelio-${name}`, rgb(hex),
        ]),
      ),
    }),
  ],
};
