/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bloomberg: {
          bg: "#0B1220",
          card: "#151E2D",
          cardHover: "#1E2A3E",
          border: "#1E293B",
          borderLight: "#334155",
          primary: "#3B82F6",
          primaryHover: "#2563EB",
          success: "#22C55E",
          danger: "#EF4444",
          warning: "#F59E0B",
          textPrimary: "#F8FAFC",
          textSecondary: "#94A3B8",
          textMuted: "#64748B",
        }
      },
      fontFamily: {
        sans: ['Inter', 'Roboto', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'glow-primary': '0 0 20px rgba(59, 130, 246, 0.25)',
        'glow-success': '0 0 20px rgba(34, 197, 94, 0.25)',
        'glow-danger': '0 0 20px rgba(239, 68, 68, 0.25)',
      }
    },
  },
  plugins: [],
}
