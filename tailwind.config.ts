import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { ink: "#1B1F1E", peacock: { DEFAULT: "#12343B", soft: "#1F4B54" }, brass: "#B08D57", stone: "#E7EAE5", porcelain: "#F7F8F6", plaster: "#C9A7A0" },
    fontFamily: { display: ["var(--font-display)", "var(--font-bn)", "serif"], sans: ["var(--font-bn)", "system-ui", "sans-serif"] },
  } },
  plugins: [],
} satisfies Config;
