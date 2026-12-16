/** @type {import('tailwindcss').Config} */

export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],

    theme: {
        extend: {
            colors: {
                platelio: {
                    dark: "#381D2A",
                    primary: "#C03221",
                    accent: "#FF6B26",
                    peach: "#FFB997",
                    cream: "#FFE6C8",
                    background: "#FFFAF5",
                },
            },

            fontFamily: {
                sans: ["Inter", "system-ui", "sans-serif"],
            },

            spacing: {
                13: "3.25rem",
                30: "7.5rem",
                100: "25rem",
                110: "27.5rem",
                120: "30rem",
            },

            opacity: {
                15: "0.15",
            },
        },
    },

    plugins: [],
};