import { createFileRoute, redirect } from "@tanstack/react-router";

// Endereço antigo: a central de ajuda agora fica em /faq
export const Route = createFileRoute("/perguntas")({
  beforeLoad: () => {
    throw redirect({ to: "/faq", replace: true });
  },
});
