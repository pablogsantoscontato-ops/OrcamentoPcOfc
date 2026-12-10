// Busca de "Perguntas e dicas" — 100% no navegador.
// Aceita várias palavras em qualquer ordem, ignora acentos e maiúsculas,
// entende sinônimos ("ram" = "memória") e tolera erros leves ("memoira").
import { HELP_QUESTIONS } from "./support-content";
import { normalizar, parecido } from "./texto";

export type ItemAjuda = (typeof HELP_QUESTIONS)[number];

export const SINONIMOS: string[][] = [
  ["ram", "memoria", "memorias", "pente", "pentes", "ddr", "ddr4", "ddr5"],
  ["placa de video", "gpu", "vga", "placa grafica", "rtx", "radeon", "geforce"],
  ["processador", "cpu", "proc", "ryzen", "intel"],
  ["fonte", "psu", "fonte de alimentacao", "watts", "watt"],
  ["placa mae", "mobo", "motherboard", "chipset"],
  ["ssd", "armazenamento", "hd", "hdd", "nvme", "disco", "m 2"],
  ["cooler", "refrigeracao", "water cooler", "ventoinha", "fan", "temperatura", "dissipador"],
  ["gabinete", "case", "torre"],
  ["pdf", "exportar", "exportacao", "baixar", "txt", "imprimir"],
  ["excluir", "apagar", "remover", "deletar", "limpar"],
  ["transferir", "outro aparelho", "outro computador"],
  ["orcamento", "teto", "limite", "gastar", "preco", "valor"],
  ["compatibilidade", "compativel", "socket", "serve", "encaixa"],
  ["celular", "mobile", "smartphone", "tablet"],
  ["como usar", "tutorial", "passo a passo", "comecar", "primeiros passos", "usar o site"],
  ["faq", "ajuda", "duvida", "duvidas", "perguntas"],
];

const IGNORAR = new Set([
  "de",
  "da",
  "do",
  "das",
  "dos",
  "e",
  "o",
  "a",
  "os",
  "as",
  "um",
  "uma",
  "para",
  "pra",
  "com",
  "que",
  "em",
  "no",
  "na",
  "nos",
  "nas",
  "qual",
  "quais",
  "como",
  "meu",
  "minha",
  "eu",
  "se",
  "ou",
  "por",
  "ao",
  "the",
]);

const FRASES = SINONIMOS.flat()
  .filter((s) => s.includes(" "))
  .sort((a, b) => b.length - a.length);

/** Separa a busca em termos (mantém frases conhecidas como "placa de video" juntas). */
export function termosDaBusca(q: string): string[] {
  let n = ` ${normalizar(q)} `;
  if (!n.trim()) return [];
  const frases: string[] = [];
  for (const f of FRASES) {
    if (n.includes(` ${f} `)) {
      frases.push(f);
      n = n.replace(` ${f} `, " ");
    }
  }
  const soltas = n
    .trim()
    .split(" ")
    .filter((p) => p && !IGNORAR.has(p));
  return [...frases, ...soltas];
}

/** Um termo vira a lista de alternativas: ele mesmo + sinônimos. */
export function expandir(termo: string): string[] {
  const alt = new Set([termo]);
  for (const g of SINONIMOS) {
    if (g.some((s) => s === termo || (termo.length >= 4 && !s.includes(" ") && parecido(termo, s))))
      g.forEach((s) => alt.add(s));
  }
  return [...alt];
}

interface Indexado {
  item: ItemAjuda;
  alvo: string;
  titulo: string;
  palavras: string[];
}

const INDICE: Indexado[] = HELP_QUESTIONS.map((item) => {
  const alvo = normalizar([item.q, item.a, item.topic, item.keywords.join(" ")].join(" "));
  return {
    item,
    alvo: ` ${alvo} `,
    titulo: ` ${normalizar(item.q)} `,
    palavras: [...new Set(alvo.split(" "))],
  };
});

export interface ResultadoBusca {
  item: ItemAjuda;
  pontos: number;
  /** palavras do item que bateram com a busca (para destacar) */
  destaques: string[];
}

export function buscarAjuda(q: string, topico = "Tudo"): ResultadoBusca[] {
  const termos = termosDaBusca(q);
  const base = INDICE.filter((x) => topico === "Tudo" || x.item.topic === topico);
  if (!termos.length) return base.map((x) => ({ item: x.item, pontos: 0, destaques: [] }));

  const res: ResultadoBusca[] = [];
  for (const x of base) {
    let pontos = 0;
    const destaques = new Set<string>();
    let todos = true;
    for (const termo of termos) {
      let achou = false;
      for (const alt of expandir(termo)) {
        if (alt.includes(" ")) {
          if (x.alvo.includes(` ${alt} `)) {
            achou = true;
            pontos += x.titulo.includes(` ${alt} `) ? 6 : 3;
            alt.split(" ").forEach((p) => destaques.add(p));
          }
          continue;
        }
        for (const p of x.palavras) {
          const exato = p === alt;
          if (exato || parecido(alt, p)) {
            achou = true;
            const peso = (exato ? 3 : 1) * (alt === termo ? 2 : 1);
            pontos += x.titulo.includes(` ${p} `) ? peso * 2 : peso;
            destaques.add(p);
          }
        }
      }
      if (!achou) {
        todos = false;
        break;
      }
    }
    if (todos) res.push({ item: x.item, pontos, destaques: [...destaques] });
  }
  return res.sort((a, b) => b.pontos - a.pontos);
}

/**
 * Divide um texto em pedaços marcados/não marcados, comparando sem acento.
 * Usado para destacar com <mark> as palavras encontradas.
 */
export function partesDestacadas(
  texto: string,
  destaques: string[],
): { t: string; marcado: boolean }[] {
  if (!destaques.length) return [{ t: texto, marcado: false }];
  const base = [...texto].map((c) => normalizar(c) || " ");
  const partes: { t: string; marcado: boolean }[] = [];
  const chars = [...texto];
  let i = 0;
  let atual = "";
  let marcado = false;
  const alvo = new Set(destaques.filter((d) => d.length >= 2));
  while (i < chars.length) {
    // início de palavra?
    if ((i === 0 || base[i - 1] === " ") && base[i] !== " ") {
      let j = i;
      while (j < chars.length && base[j] !== " ") j++;
      const palavra = base.slice(i, j).join("");
      const ehDestaque = alvo.has(palavra);
      if (ehDestaque !== marcado && atual) {
        partes.push({ t: atual, marcado });
        atual = "";
      }
      marcado = ehDestaque;
      atual += chars.slice(i, j).join("");
      i = j;
      continue;
    }
    if (marcado && atual) {
      partes.push({ t: atual, marcado });
      atual = "";
      marcado = false;
    }
    atual += chars[i];
    i++;
  }
  if (atual) partes.push({ t: atual, marcado });
  return partes;
}
