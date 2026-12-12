// ============================================================
// RELATÓRIO — gerador ÚNICO de PDF, TXT, prévia e cópia
// ------------------------------------------------------------
// Cada página monta um "modelo" (título + blocos) e este arquivo
// transforma o MESMO modelo em PDF e TXT. A prévia (componente
// RelatorioPreview) desenha os mesmos blocos na tela.
// Tudo acontece no navegador, sem servidor e sem API.
// ============================================================
import type { jsPDF } from "jspdf";
import {
  calcularTotalLinhas,
  centavos,
  formatarDataISO,
  formatarMoedaBRL,
  urlValida,
  type ComponenteLinha,
} from "./orcamento";
import { AVISO_CONSUMO, analisarCompat, ordenarAvisos, type NivelCompat } from "./compat";
import {
  AVISO_IA_PDF,
  PEDIDO_IA_FECHO,
  PEDIDO_IA_INTRO,
  PEDIDO_IA_ITENS,
  PEDIDO_IA_TITULO,
} from "./support-content";
import { normalizar } from "./texto";

export const VERSAO = "1.0";
export const AUTOR = "Pablo Gonçalves Santos";
export const RODAPE = `PC Orçamento v${VERSAO} — Gerado em pablogsantoscontato-ops.github.io/OrcamentoPcOfc`;
export const CREDITOS = `Desenvolvido por ${AUTOR} · PC Orçamento ${new Date().getFullYear()}`;
export const TEXTO_IA_TITULO = PEDIDO_IA_TITULO;
/** Linhas do pedido para IA (as mesmas no PDF, no TXT e na prévia). */
export const TEXTO_IA_LINHAS = [
  PEDIDO_IA_INTRO,
  ...PEDIDO_IA_ITENS.map((t, n) => `${n + 1}. ${t}`),
  PEDIDO_IA_FECHO,
];
export const TEXTO_IA = TEXTO_IA_LINHAS.join("\n");

export type CorCard = "verde" | "vermelho" | "";
export interface Campo {
  r: string;
  v: string;
  link?: string | null;
  prioridade?: boolean;
  largo?: boolean;
}
export type Bloco =
  | { t: "resumo"; cards: { rotulo: string; valor: string; cor: CorCard }[] }
  | { t: "secao"; texto: string }
  | { t: "info"; linhas: string[] }
  | { t: "peca"; num: number; titulo: string; campos: Campo[] }
  | { t: "avisos"; itens: { nivel: NivelCompat; texto: string }[] }
  | { t: "nota"; titulo: string; data: string; texto: string }
  | { t: "total"; rotulo: string; valor: string }
  | { t: "vazio"; texto: string };

export interface Relatorio {
  titulo: string;
  /** nome-base do arquivo, sem data e extensão */
  arquivo: string;
  /** inclui o parágrafo para colar em IA externa */
  ia: boolean;
  data: Date;
  blocos: Bloco[];
}

// ------------------------------------------------------------
// Datas
// ------------------------------------------------------------
export function fmtDataHora(d: Date | string | number | undefined): string {
  const data = d instanceof Date ? d : new Date(d ?? Date.now());
  if (Number.isNaN(data.getTime())) return "";
  return data.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function dataArquivo(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
}

// ------------------------------------------------------------
// Montagem dos blocos
// ------------------------------------------------------------
const vazio = (v: unknown) => v === undefined || v === null || String(v).trim() === "";
const ou = (v: unknown) => (vazio(v) ? "—" : String(v));

export interface OpcoesOrcamento {
  compat?: boolean;
  textoVazio?: string;
  rotuloTotal?: string;
}

export function blocosOrcamento(
  linhas: ComponenteLinha[],
  orcamentoMaximo: number,
  opcoes: OpcoesOrcamento = {},
): Bloco[] {
  const lista = Array.isArray(linhas) ? linhas : [];
  const blocos: Bloco[] = [];
  const total = calcularTotalLinhas(lista);
  const orc = centavos(orcamentoMaximo || 0);
  const dif = centavos(orc - total);
  const difCard =
    orc <= 0
      ? { rotulo: "Diferença", valor: "—", cor: "" as CorCard }
      : dif >= 0
        ? { rotulo: "Diferença", valor: `Sobrou ${formatarMoedaBRL(dif)}`, cor: "verde" as CorCard }
        : {
            rotulo: "Diferença",
            valor: `Passou ${formatarMoedaBRL(-dif)}`,
            cor: "vermelho" as CorCard,
          };

  blocos.push({
    t: "resumo",
    cards: [
      {
        rotulo: "Orçamento máximo",
        valor: orc > 0 ? formatarMoedaBRL(orc) : "Não definido",
        cor: "",
      },
      {
        rotulo: opcoes.rotuloTotal || "Total selecionado",
        valor: formatarMoedaBRL(total),
        cor: "",
      },
      difCard,
      { rotulo: "Total de itens", valor: String(lista.length), cor: "" },
    ],
  });

  if (!lista.length) {
    blocos.push({
      t: "vazio",
      texto:
        opcoes.textoVazio ||
        "Nenhuma peça selecionada. Marque as peças que deseja incluir e tente de novo.",
    });
    return blocos;
  }

  if (opcoes.compat !== false) {
    const avisos = ordenarAvisos(analisarCompat(lista));
    if (avisos.length) {
      blocos.push({
        t: "avisos",
        itens: avisos.map((a) => ({
          nivel: a.nivel,
          texto: `${a.titulo}: ${a.mensagem}${a.pecas.length ? ` (${a.pecas.join(", ")})` : ""}`,
        })),
      });
      if (avisos.some((a) => a.titulo === "Fonte")) {
        blocos.push({ t: "info", linhas: [`Sobre a estimativa de energia: ${AVISO_CONSUMO}`] });
      }
    }
  }

  if (lista.some((l) => l.compativel === "Analisar com IA")) {
    blocos.push({
      t: "info",
      linhas: [`Revisão em IA externa: ${AVISO_IA_PDF}`],
    });
  }

  blocos.push({ t: "secao", texto: "Componentes" });
  lista.forEach((l, i) => {
    const valor = Number(l.valor) || 0;
    const qtd = Math.floor(Number(l.quantidade)) || 1;
    const link = urlValida(l.link);
    const titulo = [l.categoria, l.modelo].filter((x) => !vazio(x)).join(" — ") || "Peça sem nome";
    blocos.push({
      t: "peca",
      num: i + 1,
      titulo,
      campos: [
        { r: "Marca", v: ou(l.marca) },
        { r: "Compatibilidade", v: ou(l.compatibilidade) },
        { r: "Garantia", v: ou(l.garantia) },
        { r: "Loja", v: ou(l.loja) },
        { r: "Link", v: link ?? "—", link },
        { r: "RGB", v: ou(l.rgb) },
        { r: "Cor", v: ou(l.cor) },
        { r: "Quantidade", v: String(qtd) },
        { r: "Valor unitário", v: formatarMoedaBRL(valor) },
        { r: "Subtotal", v: formatarMoedaBRL(centavos(valor * qtd)) },
        { r: "Prioridade", v: ou(l.prioridade), prioridade: true },
        { r: "Status", v: ou(l.status) },
        { r: "Data de compra", v: formatarDataISO(l.dataCompra) || "—" },
        { r: "Compatível", v: ou(l.compativel) },
        { r: "Observações", v: ou(l.observacoes), largo: true },
      ],
    });
  });
  blocos.push({ t: "total", rotulo: "Total geral", valor: formatarMoedaBRL(total) });
  return blocos;
}

export function blocosNota(texto: string, data?: string | null): Bloco[] {
  if (vazio(texto)) return [{ t: "vazio", texto: "Nenhuma nota escrita ainda." }];
  return [
    {
      t: "nota",
      titulo: "Minha nota",
      data: data ? `Atualizada em ${fmtDataHora(data)}` : "",
      texto: String(texto),
    },
  ];
}

export function corPrioridade(v: string): "alta" | "media" | "baixa" | "" {
  const n = normalizar(v);
  if (/alta|essencial|urgente/.test(n)) return "alta";
  if (/media/.test(n)) return "media";
  if (/baixa|futuro/.test(n)) return "baixa";
  return "";
}

export function rotuloLink(url: string): string {
  return url.length > 45 ? "Abrir na loja" : url;
}

export const NIVEL_ROTULO: Record<NivelCompat, string> = {
  atencao: "Atenção",
  conferir: "Conferir",
  ok: "Ok",
};

// ------------------------------------------------------------
// TXT
// ------------------------------------------------------------
export function paraTexto(modelo: Relatorio): string {
  const L: string[] = [];
  const linha = "=".repeat(60);
  const fina = "-".repeat(60);
  L.push(modelo.titulo.toUpperCase());
  L.push(`Gerado em: ${fmtDataHora(modelo.data)}`);
  L.push(linha);
  for (const b of modelo.blocos) {
    switch (b.t) {
      case "resumo":
        L.push("");
        for (const c of b.cards) L.push(`${c.rotulo}: ${c.valor}`);
        break;
      case "secao":
        L.push("", b.texto.toUpperCase(), fina);
        break;
      case "info":
        L.push("", ...b.linhas);
        break;
      case "peca":
        L.push("", `[${b.num}] ${b.titulo}`);
        for (const c of b.campos) L.push(`    ${c.r}: ${c.v}`);
        break;
      case "avisos":
        L.push("", "VERIFICAÇÃO DE COMPATIBILIDADE", fina);
        for (const a of b.itens) L.push(`  [${NIVEL_ROTULO[a.nivel].toUpperCase()}] ${a.texto}`);
        L.push("  Verificação básica e local. Confirme sempre no site do fabricante.");
        break;
      case "nota":
        L.push("", b.titulo);
        if (b.data) L.push(b.data);
        L.push(fina, b.texto);
        break;
      case "total":
        L.push("", linha, `${b.rotulo.toUpperCase()}: ${b.valor}`, linha);
        break;
      case "vazio":
        L.push("", b.texto);
        break;
    }
  }
  L.push("", fina, RODAPE);
  if (modelo.ia) L.push("", fina, TEXTO_IA_TITULO.toUpperCase(), fina, ...TEXTO_IA_LINHAS);
  L.push("", CREDITOS);
  return `${L.join("\r\n")}\r\n`;
}

// ------------------------------------------------------------
// Arquivos e área de transferência
// ------------------------------------------------------------
export function nomeArquivo(m: Relatorio, ext: string): string {
  return `${m.arquivo || "pc-orcamento"}-${dataArquivo()}.${ext}`;
}

export function baixarArquivo(
  nome: string,
  conteudo: string,
  mime: string,
  comBOM = false,
): boolean {
  try {
    const blob = new Blob([comBOM ? "\uFEFF" : "", conteudo], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nome;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  } catch {
    return false;
  }
}

export function baixarTXT(m: Relatorio): boolean {
  return baixarArquivo(nomeArquivo(m, "txt"), paraTexto(m), "text/plain;charset=utf-8", true);
}

/** Copia texto. Tenta a API moderna e depois o método antigo. Lança erro se ambos falharem. */
export async function copiarTexto(texto: string): Promise<void> {
  try {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(texto);
      return;
    }
  } catch {
    // tenta o método antigo abaixo
  }
  const ta = document.createElement("textarea");
  ta.value = texto;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand("copy");
  ta.remove();
  if (!ok) throw new Error("copiar");
}

// ------------------------------------------------------------
// PDF (jsPDF + fonte Roboto incorporada para acentos)
// ------------------------------------------------------------
let fontesCache: { regular: string; bold: string } | null = null;

function base64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let s = "";
  const passo = 0x8000;
  for (let i = 0; i < bytes.length; i += passo) {
    s += String.fromCharCode(...bytes.subarray(i, i + passo));
  }
  return btoa(s);
}

async function carregarFontes() {
  if (fontesCache) return fontesCache;
  try {
    const base = import.meta.env.BASE_URL;
    const bufs = await Promise.all(
      ["fonts/Roboto-Regular.ttf", "fonts/Roboto-Bold.ttf"].map(async (u) => {
        const r = await fetch(`${base}${u}`);
        if (!r.ok) throw new Error(u);
        return r.arrayBuffer();
      }),
    );
    fontesCache = { regular: base64(bufs[0]!), bold: base64(bufs[1]!) };
    return fontesCache;
  } catch {
    return null;
  }
}

// Remove emojis e símbolos que a fonte do PDF não desenha (e o espaço antes deles)
const RE_EMOJI =
  /\s?(?:\p{Extended_Pictographic}|\u{FE0F}|\u{FE0E}|\u{200D}|\u{20E3}|[\u{1F3FB}-\u{1F3FF}])+/gu;
const LATIN_EXTRA = "—–‘’“”•…€™";

export function pdfLimpar(t: unknown, fonteSegura: boolean): string {
  let s = String(t ?? "")
    .replace(RE_EMOJI, "")
    .replace(/\t/g, "    ")
    .replace(/\r\n?/g, "\n");
  if (!fonteSegura) {
    // Fonte padrão (sem Roboto): só Latin-1 + alguns sinais
    s = s.replace(/[^\n\x20-\xFF]/g, (c) => (LATIN_EXTRA.includes(c) ? c : ""));
  } else {
    s = s.replace(/[\uD800-\uDFFF]/g, "");
  }
  return s;
}

type RGB = [number, number, number];
const COR = {
  tinta: [18, 20, 24],
  laranja: [234, 122, 44],
  cobre: [184, 92, 30],
  texto: [17, 24, 39],
  cinza: [107, 114, 128],
  linha: [229, 231, 235],
  fundoCard: [249, 250, 251],
  verde: [18, 161, 80],
  vermelho: [220, 38, 38],
  azul: [29, 78, 216],
  branco: [255, 255, 255],
} satisfies Record<string, RGB>;
const PRIO_COR: Record<string, RGB> = {
  alta: [234, 88, 12],
  media: [180, 130, 0],
  baixa: [18, 161, 80],
};
const NIVEL_COR: Record<NivelCompat, RGB> = {
  atencao: [220, 38, 38],
  conferir: [180, 130, 0],
  ok: [18, 161, 80],
};

interface LinhaCaixa {
  h: number;
  desenhar: (y: number) => void;
}

export async function gerarPDF(modelo: Relatorio): Promise<jsPDF> {
  const [{ jsPDF: JsPDF }, fontes] = await Promise.all([import("jspdf"), carregarFontes()]);
  const doc = new JsPDF({ unit: "mm", format: "a4", orientation: "p", compress: true });
  let FONTE = "helvetica";
  if (fontes) {
    try {
      doc.addFileToVFS("Roboto-Regular.ttf", fontes.regular);
      doc.addFont("Roboto-Regular.ttf", "Roboto", "normal");
      doc.addFileToVFS("Roboto-Bold.ttf", fontes.bold);
      doc.addFont("Roboto-Bold.ttf", "Roboto", "bold");
      FONTE = "Roboto";
    } catch {
      FONTE = "helvetica";
    }
  }
  const segura = FONTE === "Roboto";
  const LIMPA = (t: unknown) => pdfLimpar(t, segura);

  const PW = 210;
  const PH = 297;
  const M = 15;
  const W = PW - 2 * M;
  const TOPO_1 = 34;
  const TOPO_N = 24;
  const BASE = PH - 16;
  let y = 0;
  const dataTxt = fmtDataHora(modelo.data);

  const fill = (c: RGB) => doc.setFillColor(c[0], c[1], c[2]);
  const draw = (c: RGB) => doc.setDrawColor(c[0], c[1], c[2]);
  const fonte = (estilo: "normal" | "bold", tam: number, cor: RGB = COR.texto!) => {
    doc.setFont(FONTE, estilo);
    doc.setFontSize(tam);
    doc.setTextColor(cor[0], cor[1], cor[2]);
  };
  const lh = (tam: number) => tam * 0.3528 * 1.38; // altura de linha em mm

  // Quebra que respeita a largura, inclusive palavras/URLs enormes
  const quebrar = (texto: string, largura: number): string[] => {
    const saida: string[] = [];
    for (const par of LIMPA(texto).split("\n")) {
      if (par === "") {
        saida.push("");
        continue;
      }
      let atual = "";
      for (const p of par.split(/( +)/)) {
        if (p === "") continue;
        const teste = atual + p;
        if (doc.getTextWidth(teste) <= largura) {
          atual = teste;
          continue;
        }
        if (/^ +$/.test(p)) {
          saida.push(atual);
          atual = "";
          continue;
        }
        if (atual.trim() !== "") {
          saida.push(atual.replace(/ +$/, ""));
          atual = "";
        }
        let resto = p;
        while (doc.getTextWidth(resto) > largura) {
          let n = resto.length;
          while (n > 1 && doc.getTextWidth(resto.slice(0, n)) > largura) n--;
          saida.push(resto.slice(0, n));
          resto = resto.slice(n);
        }
        atual = resto;
      }
      saida.push(atual.replace(/ +$/, ""));
    }
    return saida;
  };

  // Logo desenhada em vetor (fica nítida em qualquer zoom)
  const logo = (x: number, yy: number, s: number) => {
    fill(COR.laranja!);
    doc.roundedRect(x, yy, s, s, s * 0.22, s * 0.22, "F");
    fill(COR.branco!);
    doc.roundedRect(x + s * 0.2, yy + s * 0.22, s * 0.6, s * 0.4, s * 0.05, s * 0.05, "F");
    fill(COR.laranja!);
    doc.rect(x + s * 0.26, yy + s * 0.28, s * 0.48, s * 0.28, "F");
    fill(COR.branco!);
    doc.rect(x + s * 0.45, yy + s * 0.62, s * 0.1, s * 0.1, "F");
    doc.rect(x + s * 0.33, yy + s * 0.72, s * 0.34, s * 0.07, "F");
  };

  const cabecalhoGrande = () => {
    fill(COR.tinta!);
    doc.rect(0, 0, PW, 26, "F");
    fill(COR.laranja!);
    doc.rect(0, 26, PW, 0.9, "F");
    logo(M, 7.5, 11);
    fonte("bold", 15, COR.branco);
    doc.text(LIMPA(modelo.titulo), M + 14, 13.2);
    fonte("normal", 8.5, [255, 176, 107]);
    doc.text("PC Orçamento", M + 14, 18.6);
    fonte("normal", 8.5, [200, 205, 214]);
    doc.text(LIMPA(`Gerado em ${dataTxt}`), PW - M, 13.2, { align: "right" });
    y = TOPO_1;
  };
  const cabecalhoPequeno = () => {
    logo(M, 7, 6.5);
    fonte("bold", 9.5);
    doc.text(LIMPA(modelo.titulo), M + 9, 11.6);
    fonte("normal", 8, COR.cinza);
    doc.text(LIMPA(dataTxt), PW - M, 11.6, { align: "right" });
    draw(COR.laranja!);
    doc.setLineWidth(0.4);
    doc.line(M, 16, PW - M, 16);
    y = TOPO_N;
  };
  const novaPagina = () => {
    doc.addPage();
    cabecalhoPequeno();
  };
  const cabe = (h: number) => y + h <= BASE;
  const garantir = (h: number) => {
    if (!cabe(h)) novaPagina();
  };

  // Caixa feita de "linhas" indivisíveis. Se não couber inteira, vai para a
  // próxima página; se for maior que uma página, continua sem perder texto.
  const caixa = (
    linhas: LinhaCaixa[],
    estilo: { fundo?: RGB; borda?: RGB; faixa?: RGB; pad?: number; depois?: number },
  ) => {
    const pad = estilo.pad ?? 4;
    const total = linhas.reduce((s, l) => s + l.h, 0) + pad * 2;
    if (!cabe(total) && total <= BASE - TOPO_N) novaPagina();
    let i = 0;
    while (i < linhas.length) {
      const disponivel = BASE - y - pad * 2;
      let j = i;
      let soma = 0;
      while (j < linhas.length && soma + linhas[j]!.h <= disponivel) {
        soma += linhas[j]!.h;
        j++;
      }
      if (j === i) {
        if (y > TOPO_N + 0.1) {
          novaPagina();
          continue;
        }
        soma = linhas[i]!.h;
        j = i + 1;
      }
      const hSeg = soma + pad * 2;
      if (estilo.fundo) fill(estilo.fundo);
      if (estilo.borda) {
        draw(estilo.borda);
        doc.setLineWidth(0.3);
      }
      doc.roundedRect(
        M,
        y,
        W,
        hSeg,
        2.2,
        2.2,
        estilo.fundo && estilo.borda ? "FD" : estilo.fundo ? "F" : "S",
      );
      if (estilo.faixa) {
        fill(estilo.faixa);
        doc.rect(M, y + 1.2, 1.2, hSeg - 2.4, "F");
      }
      let yy = y + pad;
      for (let k = i; k < j; k++) {
        linhas[k]!.desenhar(yy);
        yy += linhas[k]!.h;
      }
      y += hSeg;
      i = j;
      if (i < linhas.length) novaPagina();
    }
    y += estilo.depois ?? 4;
  };

  const blocoResumo = (b: Extract<Bloco, { t: "resumo" }>) => {
    const gap = 3;
    const n = b.cards.length;
    const cw = (W - gap * (n - 1)) / n;
    const ch = 17;
    garantir(ch + 4);
    b.cards.forEach((c, i) => {
      const x = M + i * (cw + gap);
      fill(COR.fundoCard!);
      draw(COR.linha!);
      doc.setLineWidth(0.3);
      doc.roundedRect(x, y, cw, ch, 2, 2, "FD");
      fill(COR.laranja!);
      doc.rect(x, y + 2, 0.9, ch - 4, "F");
      fonte("normal", 7.5, COR.cinza);
      doc.text(LIMPA(c.rotulo).toUpperCase(), x + 3.5, y + 5.6);
      const cor = c.cor === "verde" ? COR.verde : c.cor === "vermelho" ? COR.vermelho : COR.texto;
      let tam = 11;
      fonte("bold", tam, cor);
      while (tam > 7 && doc.getTextWidth(LIMPA(c.valor)) > cw - 6) {
        tam -= 0.5;
        doc.setFontSize(tam);
      }
      quebrar(c.valor, cw - 6)
        .slice(0, 2)
        .forEach((t, k) => doc.text(t, x + 3.5, y + 11.5 + k * lh(tam)));
    });
    y += ch + 5;
  };

  const blocoSecao = (b: Extract<Bloco, { t: "secao" }>) => {
    garantir(12 + 30);
    fonte("bold", 12, COR.cobre);
    doc.text(LIMPA(b.texto), M, y + 4.5);
    draw(COR.laranja!);
    doc.setLineWidth(0.5);
    doc.line(M, y + 6.6, M + W, y + 6.6);
    y += 10;
  };

  const blocoInfo = (b: Extract<Bloco, { t: "info" }>) => {
    fonte("normal", 8.5, COR.cinza);
    const ls = b.linhas.flatMap((t) => quebrar(t, W - 10));
    caixa(
      ls.map((t) => ({
        h: lh(8.5),
        desenhar: (yy: number) => {
          fonte("normal", 8.5, COR.cinza);
          doc.text(t, M + 5, yy + 3.2);
        },
      })),
      { fundo: COR.fundoCard, borda: COR.linha, pad: 3 },
    );
  };

  const blocoPeca = (b: Extract<Bloco, { t: "peca" }>) => {
    const inner = W - 10;
    const colGap = 5;
    const COLS = 3;
    const colW = (inner - colGap * (COLS - 1)) / COLS;
    const linhas: LinhaCaixa[] = [];
    fonte("bold", 11.5);
    const tit = quebrar(b.titulo, inner - 9);
    linhas.push({
      h: tit.length * lh(11.5) + 2.5,
      desenhar: (yy) => {
        fill(COR.laranja!);
        doc.circle(M + 6.6, yy + 2.6, 2.6, "F");
        fonte("bold", 8, COR.branco);
        doc.text(String(b.num), M + 6.6, yy + 3.6, { align: "center" });
        fonte("bold", 11.5);
        tit.forEach((t, i) => doc.text(t, M + 11, yy + 3.9 + i * lh(11.5)));
      },
    });
    const preparar = (c: Campo, largura: number) => {
      fonte("normal", 9);
      const ls = quebrar(c.link ? rotuloLink(c.link) : c.v, largura);
      return { c, ls, h: 3.6 + ls.length * lh(9) + 1.6 };
    };
    const desenharCampo = (p: ReturnType<typeof preparar>, x: number, yy: number) => {
      fonte("normal", 6.8, COR.cinza);
      doc.text(LIMPA(p.c.r).toUpperCase(), x, yy + 2.6);
      let cor = COR.texto!;
      let estilo: "normal" | "bold" = "normal";
      if (p.c.link) cor = COR.azul!;
      if (p.c.prioridade) {
        const pc = corPrioridade(p.c.v);
        if (pc) {
          cor = PRIO_COR[pc]!;
          estilo = "bold";
        }
      }
      if (p.c.r === "Subtotal") estilo = "bold";
      fonte(estilo, 9, cor);
      p.ls.forEach((t, i) => {
        const ty = yy + 3.6 + 3.1 + i * lh(9);
        doc.text(t, x, ty);
        if (p.c.link && t) {
          const tw = doc.getTextWidth(t);
          draw(COR.azul!);
          doc.setLineWidth(0.2);
          doc.line(x, ty + 0.7, x + tw, ty + 0.7);
          doc.link(x, ty - 3.2, tw, 4.2, { url: p.c.link });
        }
      });
    };
    const normais = b.campos.filter((c) => !c.largo);
    const largos = b.campos.filter((c) => c.largo);
    for (let i = 0; i < normais.length; i += COLS) {
      const prep = normais.slice(i, i + COLS).map((c) => preparar(c, colW));
      linhas.push({
        h: Math.max(...prep.map((x) => x.h)),
        desenhar: (yy) =>
          prep.forEach((pc, k) => desenharCampo(pc, M + 5 + k * (colW + colGap), yy)),
      });
    }
    for (const c of largos) {
      fonte("normal", 9);
      const ls = quebrar(c.v, inner);
      linhas.push({
        h: 3.8,
        desenhar: (yy) => {
          draw(COR.linha!);
          doc.setLineWidth(0.2);
          doc.line(M + 5, yy + 0.2, M + W - 5, yy + 0.2);
          fonte("normal", 6.8, COR.cinza);
          doc.text(LIMPA(c.r).toUpperCase(), M + 5, yy + 3.2);
        },
      });
      for (const t of ls) {
        linhas.push({
          h: lh(9),
          desenhar: (yy) => {
            fonte("normal", 9);
            doc.text(t, M + 5, yy + 3.1);
          },
        });
      }
    }
    caixa(linhas, { fundo: COR.branco, borda: COR.linha, faixa: COR.laranja, pad: 3.5 });
  };

  const blocoAvisos = (b: Extract<Bloco, { t: "avisos" }>) => {
    const linhas: LinhaCaixa[] = [
      {
        h: 6,
        desenhar: (yy) => {
          fonte("bold", 10.5);
          doc.text("Verificação de compatibilidade", M + 5, yy + 4);
        },
      },
    ];
    const rw = 18;
    for (const a of b.itens) {
      fonte("normal", 9);
      const ls = quebrar(a.texto, W - 10 - rw);
      ls.forEach((t, i) => {
        linhas.push({
          h: lh(9) + (i === ls.length - 1 ? 1.2 : 0),
          desenhar: (yy) => {
            if (i === 0) {
              fonte("bold", 8.5, NIVEL_COR[a.nivel]);
              doc.text(NIVEL_ROTULO[a.nivel], M + 5, yy + 3.2);
            }
            fonte("normal", 9);
            doc.text(t, M + 5 + rw, yy + 3.2);
          },
        });
      });
    }
    linhas.push({
      h: 5,
      desenhar: (yy) => {
        fonte("normal", 7.5, COR.cinza);
        doc.text(
          "Verificação básica e local. Confirme sempre no site do fabricante.",
          M + 5,
          yy + 3.8,
        );
      },
    });
    caixa(linhas, { fundo: [255, 247, 237], borda: [253, 215, 170], pad: 3.5, depois: 5 });
  };

  const blocoNota = (b: Extract<Bloco, { t: "nota" }>) => {
    const linhas: LinhaCaixa[] = [];
    fonte("bold", 12);
    const tit = quebrar(b.titulo, W - 10);
    linhas.push({
      h: tit.length * lh(12) + 1,
      desenhar: (yy) => {
        fonte("bold", 12, COR.cobre);
        tit.forEach((t, i) => doc.text(t, M + 5, yy + 4 + i * lh(12)));
      },
    });
    if (b.data)
      linhas.push({
        h: 5.5,
        desenhar: (yy) => {
          fonte("normal", 8, COR.cinza);
          doc.text(LIMPA(b.data), M + 5, yy + 3.6);
        },
      });
    fonte("normal", 10);
    for (const t of quebrar(b.texto, W - 10)) {
      linhas.push({
        h: lh(10),
        desenhar: (yy) => {
          fonte("normal", 10);
          if (t) doc.text(t, M + 5, yy + 3.5);
        },
      });
    }
    caixa(linhas, { fundo: COR.branco, borda: COR.linha, faixa: COR.laranja, pad: 4 });
  };

  const blocoTotal = (b: Extract<Bloco, { t: "total" }>) => {
    const h = 17;
    garantir(h + 4);
    fill(COR.tinta!);
    doc.roundedRect(M, y, W, h, 2.5, 2.5, "F");
    fill(COR.laranja!);
    doc.rect(M, y + 2, 1.4, h - 4, "F");
    fonte("bold", 10, [200, 205, 214]);
    doc.text(LIMPA(b.rotulo).toUpperCase(), M + 6, y + 10.6);
    fonte("bold", 17, COR.laranja);
    doc.text(LIMPA(b.valor), M + W - 6, y + 11.4, { align: "right" });
    y += h + 6;
  };

  const blocoVazio = (b: Extract<Bloco, { t: "vazio" }>) => {
    fonte("normal", 10, COR.cinza);
    caixa(
      quebrar(b.texto, W - 12).map((t) => ({
        h: lh(10),
        desenhar: (yy: number) => {
          fonte("normal", 10, COR.cinza);
          doc.text(t, PW / 2, yy + 3.6, { align: "center" });
        },
      })),
      { fundo: COR.fundoCard, borda: COR.linha, pad: 6 },
    );
  };

  // Caixa destacada com o pedido para a IA (antes do rodapé e dos créditos)
  const blocoPedidoIA = () => {
    const ls: LinhaCaixa[] = [];
    fonte("bold", 10.5);
    ls.push({
      h: 7,
      desenhar: (yy) => {
        fonte("bold", 10.5, COR.cobre);
        doc.text(LIMPA(TEXTO_IA_TITULO), M + 6, yy + 4.6);
      },
    });
    TEXTO_IA_LINHAS.forEach((linha, n) => {
      const negrito = n === 0 || n === TEXTO_IA_LINHAS.length - 1;
      const recuo = /^\d+\. /.test(linha) ? 4 : 0;
      fonte(negrito ? "bold" : "normal", 8.6);
      const partes = quebrar(linha, W - 14 - recuo);
      partes.forEach((t, k) => {
        ls.push({
          h: lh(8.6) + (k === partes.length - 1 ? 1.2 : 0),
          desenhar: (yy) => {
            fonte(negrito ? "bold" : "normal", 8.6, COR.texto);
            doc.text(t, M + 6 + (k > 0 ? recuo : 0), yy + 3.3);
          },
        });
      });
    });
    caixa(ls, { fundo: [255, 247, 237], borda: [253, 215, 170], faixa: COR.laranja, pad: 4 });
  };

  const rodapeFinal = () => {
    const linhas: LinhaCaixa[] = [
      {
        h: 6,
        desenhar: (yy) => {
          fonte("bold", 9);
          doc.text(LIMPA(RODAPE), PW / 2, yy + 4, { align: "center" });
        },
      },
    ];
    // Créditos sempre por último
    linhas.push({
      h: 8,
      desenhar: (yy) => {
        fonte("bold", 9, COR.cobre);
        doc.text(LIMPA(CREDITOS), PW / 2, yy + 5.5, { align: "center" });
      },
    });
    const h = linhas.reduce((s, l) => s + l.h, 0) + 4;
    garantir(h + 2);
    draw(COR.linha!);
    doc.setLineWidth(0.3);
    doc.line(M, y, M + W, y);
    let yy = y + 2;
    for (const l of linhas) {
      l.desenhar(yy);
      yy += l.h;
    }
    y = yy;
  };

  cabecalhoGrande();
  for (const b of modelo.blocos) {
    switch (b.t) {
      case "resumo":
        blocoResumo(b);
        break;
      case "secao":
        blocoSecao(b);
        break;
      case "info":
        blocoInfo(b);
        break;
      case "peca":
        blocoPeca(b);
        break;
      case "avisos":
        blocoAvisos(b);
        break;
      case "nota":
        blocoNota(b);
        break;
      case "total":
        blocoTotal(b);
        break;
      case "vazio":
        blocoVazio(b);
        break;
    }
  }
  if (modelo.ia) blocoPedidoIA();
  rodapeFinal();

  // Rodapé "Página X de Y" em todas as páginas
  const paginas = doc.getNumberOfPages();
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p);
    draw(COR.linha!);
    doc.setLineWidth(0.3);
    doc.line(M, PH - 11, PW - M, PH - 11);
    fonte("normal", 7.5, COR.cinza);
    doc.text(LIMPA(`PC Orçamento v${VERSAO} · ${AUTOR}`), M, PH - 6.5);
    doc.text(LIMPA(`Página ${p} de ${paginas}`), PW - M, PH - 6.5, { align: "right" });
  }
  return doc;
}

export async function baixarPDF(m: Relatorio): Promise<void> {
  const doc = await gerarPDF(m);
  doc.save(nomeArquivo(m, "pdf"));
}

/** true se alguma peça foi marcada "Analisar com IA" (o PDF ganha a orientação de revisão externa). */
export function needsExternalReview(linhas: Pick<ComponenteLinha, "compativel">[]): boolean {
  return linhas.some((linha) => linha.compativel === "Analisar com IA");
}
