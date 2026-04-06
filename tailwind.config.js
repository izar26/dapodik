/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#2563eb", // Blue-600 (SaaS standard)
        secondary: "#64748b", // Slate-500
        background: "#f8fafc", // Slate-50
        surface: "#ffffff",
      }
    },
  },
  plugins: [],
}
