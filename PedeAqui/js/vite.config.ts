import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  plugins: [react(), tailwind()],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    outDir: ".build",
    emptyOutDir: true,
    lib: {
      entry: path.resolve(import.meta.dirname, "src/main.tsx"),
      name: "PedeAqui",
      formats: ["iife"],
      fileName: () => "cliente.js",
      cssFileName: "style",
    },
  },
});
