import { defineConfig, type Plugin } from "vite";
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

// Política de segurança (CSP) só no site gerado: só executa scripts do próprio site,
// sem scripts inline, sem eval, conexão externa só com o banco da conta (Supabase)
// e sem plugins/iframes de terceiros.
// (No modo dev o Vite precisa de scripts inline, por isso não se aplica lá.)
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://fzvahgifespfvrgfunjy.supabase.co",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  "frame-src 'none'",
  "worker-src 'none'",
  "manifest-src 'self'",
].join("; ");

function politicaSeguranca(): Plugin {
  return {
    name: "politica-seguranca",
    apply: "build",
    transformIndexHtml(html) {
      return html.replace(
        /<meta charset="UTF-8" \/>/i,
        (m) => `${m}\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      );
    },
  };
}

export default defineConfig({
  base: normalizarBase(process.env["BASE_PATH"]),
  plugins: [
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    politicaSeguranca(),
  ],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
