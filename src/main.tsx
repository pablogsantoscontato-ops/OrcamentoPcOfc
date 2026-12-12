import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import "@fontsource-variable/dm-sans";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/600.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "@fontsource/ibm-plex-mono/700.css";
import "./styles.css";
import { iniciarArmazenamento } from "./lib/storage";

// O roteador é criado só depois do login conferido (o endereço pode mudar, ex.: link do e-mail).
const criarRouter = () =>
  createRouter({
    routeTree,
    // Mesmo caminho-base do Vite: "/" localmente e "/<repositorio>/" no GitHub Pages.
    basepath: import.meta.env.BASE_URL,
    scrollRestoration: true,
  });

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof criarRouter>;
  }
}

const el = document.getElementById("root");
if (el) {
  el.innerHTML =
    '<p style="font:500 15px/1.5 system-ui,sans-serif;text-align:center;padding:40vh 16px 0;opacity:.7">Carregando…</p>';
  // Antes de mostrar as páginas: confere o login e traz os dados da conta
  void iniciarArmazenamento().then(({ tipo, erro }) => {
    const base = import.meta.env.BASE_URL;
    if (erro)
      window.history.replaceState(null, "", `${base}conta?aviso=${encodeURIComponent(erro)}`);
    else if (tipo === "recovery")
      window.history.replaceState(null, "", `${base}conta?modo=nova-senha`);
    else if (tipo === "signup" || tipo === "email_change" || tipo === "magiclink")
      window.history.replaceState(null, "", `${base}conta?confirmado=1`);
    el.innerHTML = "";
    mostrar(el);
  });
}

function mostrar(el: HTMLElement) {
  const router = criarRouter();
  createRoot(el).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
}
