// Aplica o tema salvo antes de pintar a página (evita "piscar" claro/escuro).
// Fica em arquivo separado para a política de segurança (CSP) proibir scripts inline.
try {
  var t = localStorage.getItem("theme");
  if (t !== "dark" && t !== "light")
    t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", t);
} catch (e) {
  /* sem acesso ao armazenamento: fica o tema padrão */
}
