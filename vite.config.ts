import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Tailwind CSS: klasslarni kodimizdan topib, faqat ishlatilganlarini CSS faylga yozadi.
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  root: "src/web",
  publicDir: "../../public",
  plugins: [react(), tailwindcss()],
  build: { outDir: "../../dist", emptyOutDir: true },
  server: { proxy: { "/api": "http://127.0.0.1:8787" } },
});
