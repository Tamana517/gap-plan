/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "rgb(var(--ink) / <alpha-value>)", muted: "rgb(var(--ink-muted) / <alpha-value>)", faint: "rgb(var(--ink-faint) / <alpha-value>)" },
        panel: { bg: "rgb(var(--panel-bg) / <alpha-value>)", surface: "rgb(var(--panel-surface) / <alpha-value>)", raised: "rgb(var(--panel-raised) / <alpha-value>)", line: "rgb(var(--panel-line) / <alpha-value>)" },
        pressure: { low: "#3DD68C", mid: "#D99A20", high: "#E9543F" },
        energy: { low: "#7567D9", normal: "#2F8FCA", high: "#E47B25" },
      },
      fontFamily: { display: ["'Space Grotesk'", "sans-serif"], body: ["'Inter'", "sans-serif"], mono: ["'JetBrains Mono'", "monospace"] },
      boxShadow: { panel: "0 1px 0 rgba(255,255,255,0.03) inset, 0 12px 30px -12px rgba(0,0,0,0.25)" },
      keyframes: {
        rise: { "0%": { opacity: 0, transform: "translateY(8px)" }, "100%": { opacity: 1, transform: "translateY(0)" } },
        pulseRing: { "0%,100%": { boxShadow: "0 0 0 0 rgba(233,84,63,0.25)" }, "50%": { boxShadow: "0 0 0 6px rgba(233,84,63,0)" } },
      },
      animation: { rise: "rise .45s ease both", pulseRing: "pulseRing 1.8s ease-in-out infinite" },
    },
  },
  plugins: [],
};
