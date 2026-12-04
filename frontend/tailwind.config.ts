import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1rem", md: "1.25rem", lg: "1.5rem" },
      screens: { "2xl": "1280px" }
    },
    extend: {
      colors: {
        primary: { DEFAULT: "#2563EB", hover: "#1D4ED8", soft: "#EFF6FF" },
        secondary: "#0F172A",
        background: "#F8FAFC",
        surface: { DEFAULT: "#FFFFFF", muted: "#F1F5F9" },
        border: "#E2E8F0",
        text: { primary: "#0F172A", secondary: "#475569", muted: "#64748B" },
        success: { DEFAULT: "#16A34A", soft: "#F0FDF4" },
        warning: { DEFAULT: "#F59E0B", soft: "#FFFBEB" },
        danger: { DEFAULT: "#DC2626", soft: "#FEF2F2" },
        info: { DEFAULT: "#0C8599", soft: "#ECFEFF" }
      },
      borderRadius: { control: "8px", card: "12px" },
      boxShadow: { card: "0 1px 2px rgba(15, 23, 42, 0.05)", lift: "0 12px 30px rgba(15, 23, 42, 0.08)" },
      keyframes: { "fade-up": { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "translateY(0)" } } },
      animation: { "fade-up": "fade-up .25s ease-out both" },
      fontFamily: { sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"] }
    }
  },
  plugins: []
};

export default config;
