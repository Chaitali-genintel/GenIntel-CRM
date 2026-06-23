/** @type {import('tailwindcss').Config} */
 
export default {
 
  content: [
 
    "./index.html",
 
    "./src/**/*.{js,ts,jsx,tsx}",

  ],
 
  theme: {
 
    extend: {
 
      colors: {
 
        primary: "#2563eb",
 
        secondary: "#0f172a",
 
        accent: "#10b981",
 
        lightbg: "#f8fafc",
 
        cardbg: "#ffffff",
 
        muted: "#64748b",
 
        borderclr: "#e2e8f0",
 
        danger: "#ef4444",
 
        warning: "#f59e0b",
 
        success: "#22c55e"

      },
 
      boxShadow: {
 
        card: "0 2px 10px rgba(0,0,0,0.05)",
 
        sidebar: "0 0 15px rgba(0,0,0,0.08)"

      },
 
      borderRadius: {
 
        xl2: "1rem"

      },
 
      fontFamily: {
 
        sans: ["Inter", "sans-serif"]

      }

    },

  },
 
  plugins: [],

}
 