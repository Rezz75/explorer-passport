import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-isi)", "system-ui", "Segoe UI", "sans-serif"],
        judul: ["var(--font-judul)", "var(--font-isi)", "system-ui", "sans-serif"],
      },
      colors: {
        kertas: "var(--kertas)",
        lembar: "var(--lembar)",
        lembar: "var(--lembar)",
        tinta: "var(--tinta)",
        samudra: "var(--samudra)",
        "samudra-2": "var(--samudra-2)",
        redup: "var(--redup)",
        garis: "var(--garis)",
        emas: "var(--emas)",
        "emas-tua": "var(--emas-tua)",
        tech: "var(--tech)",
        "tech-muda": "var(--tech-muda)",
        lang: "var(--lang)",
        "lang-muda": "var(--lang-muda)",
        lead: "var(--lead)",
        "lead-muda": "var(--lead-muda)",
        "primer-tipis": "var(--tipis)",
      },
      keyframes: {
        kilau: { "0%,100%": { opacity: "0.55" }, "50%": { opacity: "1" } },
      },
      animation: { kilau: "kilau 2.4s ease-in-out infinite" },
    },
  },
  plugins: [],
};

export default config;
