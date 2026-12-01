import type { Config } from "tailwindcss";
export default {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: { navy: "#14283f", gold: "#d69b3b", ink: "#17202b" },
      boxShadow: { soft: "0 18px 55px rgba(20,40,63,.09)" },
    }
  },
  plugins: []
} satisfies Config;
