import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      "/health": "http://localhost:8000",
      "/sources": "http://localhost:8000",
      "/segments": "http://localhost:8000",
      "/forecasts": "http://localhost:8000",
      "/experiments": "http://localhost:8000",
      "/benchmarks": "http://localhost:8000",
      "/data-quality": "http://localhost:8000",
      "/jakarta": "http://localhost:8000",
      "/spatial": "http://localhost:8000",
    },
  },
});
