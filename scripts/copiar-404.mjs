// GitHub Pages não conhece as rotas do React. Quando alguém abre /detalhes diretamente,
// o GitHub entrega o 404.html; por isso ele é uma cópia do index.html e o roteador
// carrega a página certa no navegador. O .nojekyll evita o processamento do Jekyll.
import { copyFile, writeFile, access } from "node:fs/promises";
import { resolve } from "node:path";

const dist = resolve(process.cwd(), "dist");
await access(resolve(dist, "index.html"));
await copyFile(resolve(dist, "index.html"), resolve(dist, "404.html"));
await writeFile(resolve(dist, ".nojekyll"), "");
console.log("dist pronto: index.html, 404.html e .nojekyll");
