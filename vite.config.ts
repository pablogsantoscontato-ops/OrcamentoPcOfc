import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import path from "node:path";

// Caminho-base do site. No GitHub Pages o workflow define BASE_PATH=/<nome-do-repositorio>/.
// Localmente (npm run dev / preview) o site roda em "/".
function normalizarBase(valor: string | undefined): string {
  if (!valor || valor === "/") return "/";
  return `/${valor.replace(/^\/+|\/+$/g, "")}/`;
}

export default defineConfig({
  base: normalizarBase(process.env["BASE_PATH"]),
  plugins: [tanstackRouter({ target: "react", autoCodeSplitting: true }), react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
