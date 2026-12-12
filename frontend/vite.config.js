import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

// https://vite.dev/config/
export default defineConfig({
  envDir: process.env.VITE_PORTFOLIO_GUEST === "true" ? false : undefined,
  server: {
    proxy: process.env.VITE_PORTFOLIO_GUEST === "true" ? { "/api": "http://127.0.0.1:5012" } : undefined,
    port: 5173, // ✅ Forces Vite to use port 5173
  },
  plugins: [react()],
})
