/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0b0f19",
        card: "#111827",
        primary: {
          DEFAULT: "#6366f1",
          hover: "#4f46e5"
        },
        accent: "#10b981",
        border: "#1f2937",
        textMuted: "#9ca3af"
      }
    },
  },
  plugins: [],
}
