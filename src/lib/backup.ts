// ============================================================
// BACKUP — exportar, validar, importar (substituir/mesclar) e apagar.
// Tudo no navegador. O conteúdo importado é tratado SEMPRE como texto
// (nunca HTML ou código) e campos desconhecidos são ignorados.
// ============================================================
import {
  LIMITE_NOTAS,
  MAX_ORCAMENTO,
  MAX_PRECO,
  MAX_QUANTIDADE,
  calcularTotalLinhas,
  centavos,
  formatarDataISO,
  type ComponenteLinha,
  type OrcamentoSalvo,
} from "./orcamento";
import { normalizar } from "./texto";
import {
  STORAGE_KEYS,
  avisarDadosAlterados,
  ler,
  lerConfig,
  lerJSON,
  remover,
  salvar,
  salvarConfig,
  salvarJSON,
} from "./storage";
import { avisosOcultos, definirAvisosOcultos } from "./compat";
import { readChat, type ChatMessage } from "./chat-storage";
import { blocosNota, blocosOrcamento, fmtDataHora, type Bloco, type Relatorio } from "./relatorio";

export const FORMATO = "pc-orcamento-backup";
export const VERSAO_FORMATO = 1;
export const TAMANHO_MAX = 5 * 1024 * 1024; // 5 MB

const CAMPOS_TEXTO: Record<string, number> = {
  categoria: 60,
  marca: 60,
  modelo: 100,
  compatibilidade: 60,
  garantia: 30,
  loja: 60,
  link: 500,
  rgb: 30,
  cor: 30,
  prioridade: 30,
  status: 30,
  observacoes: 200,
  compativel: 30,
};

export interface DadosBackup {
  linhas: ComponenteLinha[];
  atual: OrcamentoSalvo | null;
  historico: OrcamentoSalvo[];
  notas: string;
  notasData: string;
  config: { tema: "" | "light" | "dark"; orcamentoMaximo: number; ocultarAvisos: boolean };
  atlas: ChatMessage[];
}

export interface ArquivoBackup {
  formato: typeof FORMATO;
  versao: number;
  app: string;
  exportadoEm: string;
  dados: DadosBackup;
}

// ------------------------------------------------------------
// Coleta dos dados atuais
// ------------------------------------------------------------
export function coletar(): DadosBackup {
  const lista = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  const tema = ler(STORAGE_KEYS.theme);
  return {
    linhas: lista<ComponenteLinha>(lerJSON(STORAGE_KEYS.linhas, [])),
    atual: lerJSON<OrcamentoSalvo | null>(STORAGE_KEYS.atual, null),
    historico: lista<OrcamentoSalvo>(lerJSON(STORAGE_KEYS.historico, [])),
    notas: ler(STORAGE_KEYS.notas) ?? "",
    notasData: ler(STORAGE_KEYS.notasData) ?? "",
    config: {
      tema: tema === "dark" || tema === "light" ? tema : "",
      orcamentoMaximo: centavos(lerConfig().orcamentoMaximo),
      ocultarAvisos: avisosOcultos(),
    },
    atlas: readChat(localStorage),
  };
}

export function montarBackup(): ArquivoBackup {
  return {
    formato: FORMATO,
    versao: VERSAO_FORMATO,
    app: "PC Orçamento",
    exportadoEm: new Date().toISOString(),
    dados: coletar(),
  };
}

export function registrarBackupFeito(): void {
  salvar(STORAGE_KEYS.ultimoBackup, new Date().toISOString());
}

/** Relatório (PDF/TXT) com tudo: peças, histórico e notas. */
export function relatorioBackup(): Relatorio {
  const d = coletar();
  const blocos: Bloco[] = [];
  blocos.push({ t: "secao", texto: "Orçamento atual (página Início)" });
  for (const b of blocosOrcamento(d.linhas, d.config.orcamentoMaximo, {
    rotuloTotal: "Total de todas as peças",
    textoVazio: "Nenhuma peça cadastrada no Início.",
  })) {
    blocos.push(
      b.t === "secao" ? { t: "info", linhas: [`Peças cadastradas (${d.linhas.length})`] } : b,
    );
  }
  blocos.push({ t: "secao", texto: `Histórico (${d.historico.length})` });
  if (!d.historico.length) blocos.push({ t: "vazio", texto: "Nenhum orçamento no histórico." });
  d.historico.forEach((h, i) => {
    const linhas = Array.isArray(h.linhas) ? h.linhas : [];
    blocos.push({
      t: "info",
      linhas: [
        `Orçamento ${i + 1} — ${fmtDataHora(h.data || h.timestamp)} — ${linhas.length} peça(s)`,
      ],
    });
    blocos.push(
      ...blocosOrcamento(linhas, h.orcamentoMaximo || 0, {
        rotuloTotal: "Total",
        textoVazio: "Este orçamento não tem peças.",
      }).filter((b) => b.t !== "secao"),
    );
  });
  blocos.push({ t: "secao", texto: "Notas" });
  blocos.push(...blocosNota(d.notas, d.notasData));
  return {
    titulo: "Backup do PC Orçamento",
    arquivo: "pc-orcamento-backup",
    ia: true,
    data: new Date(),
    blocos,
  };
}

// ------------------------------------------------------------
// CSV (Excel pt-BR: ";" como separador, vírgula decimal, BOM UTF-8)
// ------------------------------------------------------------
function csvCampo(v: unknown): string {
  let s = v === undefined || v === null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // evita fórmulas ao abrir no Excel
  if (/[";\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}
function csvNumero(n: number): string {
  return centavos(n).toFixed(2).replace(".", ",");
}

export function gerarCSV(linhas: ComponenteLinha[]): string {
  const cab = [
    "Categoria",
    "Marca",
    "Modelo",
    "Compatibilidade",
    "Garantia",
    "Loja",
    "Link",
    "RGB",
    "Cor",
    "Quantidade",
    "Valor unitário (R$)",
    "Subtotal (R$)",
    "Prioridade",
    "Status",
    "Data de compra",
    "Compatível",
    "Observações",
    "Selecionada",
  ];
  const corpo = linhas.map((l) => {
    const qtd = Math.floor(Number(l.quantidade)) || 1;
    const valor = Number(l.valor) || 0;
    return [
      ...[
        l.categoria,
        l.marca,
        l.modelo,
        l.compatibilidade,
        l.garantia,
        l.loja,
        l.link,
        l.rgb,
        l.cor,
      ].map(csvCampo),
      String(qtd),
      csvNumero(valor),
      csvNumero(valor * qtd),
      ...[l.prioridade, l.status, formatarDataISO(l.dataCompra), l.compativel, l.observacoes].map(
        csvCampo,
      ),
      l.selecionado ? "Sim" : "Não",
    ].join(";");
  });
  return `${[cab.map(csvCampo).join(";"), ...corpo].join("\r\n")}\r\n`;
}

// ------------------------------------------------------------
// Validação e limpeza do arquivo importado
// ------------------------------------------------------------
function texto(v: unknown, max: number): string {
  const s =
    typeof v === "string" ? v : typeof v === "number" && Number.isFinite(v) ? String(v) : "";
  // remove caracteres de controle (exceto quebra de linha e tab)
  // eslint-disable-next-line no-control-regex
  return s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, max);
}
function numero(v: unknown, min: number, max: number): number {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(",", "."));
  if (!Number.isFinite(n)) return min;
  return Math.min(Math.max(n, min), max);
}
function dataISO(v: unknown): string {
  if (typeof v !== "string" && typeof v !== "number") return "";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

function limparLinha(l: unknown): ComponenteLinha | null {
  if (!l || typeof l !== "object" || Array.isArray(l)) return null;
  const o = l as Record<string, unknown>;
  const out: Record<string, unknown> = { id: 0, selecionado: o["selecionado"] === true };
  for (const [c, max] of Object.entries(CAMPOS_TEXTO)) out[c] = texto(o[c], max);
  out["quantidade"] = Math.round(numero(o["quantidade"], 1, MAX_QUANTIDADE)) || 1;
  out["valor"] = centavos(numero(o["valor"], 0, MAX_PRECO));
  const dc = o["dataCompra"];
  out["dataCompra"] = typeof dc === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dc) ? dc : "";
  return out as unknown as ComponenteLinha;
}

function limparLinhas(lista: unknown): ComponenteLinha[] {
  if (!Array.isArray(lista)) return [];
  return lista
    .slice(0, 500)
    .map(limparLinha)
    .filter((l): l is ComponenteLinha => l !== null)
    .map((l, i) => ({ ...l, id: i + 1 }));
}

function limparOrcamento(o: unknown): OrcamentoSalvo | null {
  if (!o || typeof o !== "object" || Array.isArray(o)) return null;
  const r = o as Record<string, unknown>;
  const linhas = limparLinhas(r["linhas"]);
  return {
    id: Math.round(numero(r["id"], 0, 9e15)) || Date.now(),
    data: dataISO(r["data"] ?? r["timestamp"]) || new Date().toISOString(),
    orcamentoMaximo: centavos(numero(r["orcamentoMaximo"], 0, MAX_ORCAMENTO)),
    linhas,
    total: calcularTotalLinhas(linhas),
  };
}

function limparChat(v: unknown): ChatMessage[] {
  if (!Array.isArray(v)) return [];
  return v.slice(-200).flatMap((m: unknown): ChatMessage[] => {
    if (!m || typeof m !== "object") return [];
    const r = m as Record<string, unknown>;
    if (r["role"] !== "user" && r["role"] !== "assistant") return [];
    const partes = Array.isArray(r["parts"]) ? r["parts"] : [];
    const t = partes
      .map((p: unknown) =>
        p && typeof p === "object" && typeof (p as { text?: unknown }).text === "string"
          ? (p as { text: string }).text
          : "",
      )
      .join("\n");
    const txt = texto(t, 2000);
    return txt
      ? [
          {
            id: texto(r["id"], 64) || `imp-${Math.random().toString(36).slice(2)}`,
            role: r["role"],
            parts: [{ type: "text", text: txt }],
          },
        ]
      : [];
  });
}

export interface BackupValidado {
  exportadoEm: string;
  avisos: string[];
  dados: DadosBackup;
}

/** Lê o texto do arquivo e devolve dados limpos, ou lança Error com mensagem amigável. */
export function validarBackup(textoArquivo: string): BackupValidado {
  let obj: unknown;
  try {
    obj = JSON.parse(textoArquivo);
  } catch {
    throw new Error("O arquivo não é um JSON válido.");
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj))
    throw new Error("O arquivo não tem o formato de backup do PC Orçamento.");
  const r = obj as Record<string, unknown>;
  if (r["formato"] !== FORMATO) throw new Error("Este arquivo não é um backup do PC Orçamento.");
  const versao = r["versao"];
  if (typeof versao !== "number" || versao < 1) throw new Error("A versão do backup é inválida.");
  if (versao > VERSAO_FORMATO)
    throw new Error(
      "Este backup foi feito por uma versão mais nova do site. Atualize a página e tente de novo.",
    );
  const d = r["dados"];
  if (!d || typeof d !== "object" || Array.isArray(d))
    throw new Error('O backup não contém a seção "dados".');
  const dd = d as Record<string, unknown>;
  if (!("linhas" in dd) && !("historico" in dd) && !("notas" in dd))
    throw new Error("O backup não tem peças, histórico nem notas.");

  const avisos: string[] = [];
  let notas = texto(dd["notas"], 1_000_000);
  if (notas.length > LIMITE_NOTAS) {
    notas = notas.slice(0, LIMITE_NOTAS);
    avisos.push("A nota tinha mais de 3.000 caracteres e foi cortada no limite.");
  }
  const historico = Array.isArray(dd["historico"])
    ? dd["historico"]
        .slice(0, 300)
        .map(limparOrcamento)
        .filter((h): h is OrcamentoSalvo => h !== null)
    : [];
  const cfg =
    dd["config"] && typeof dd["config"] === "object"
      ? (dd["config"] as Record<string, unknown>)
      : {};
  const tema = cfg["tema"];
  return {
    exportadoEm: dataISO(r["exportadoEm"]),
    avisos,
    dados: {
      linhas: limparLinhas(dd["linhas"]),
      atual: limparOrcamento(dd["atual"]),
      historico,
      notas,
      notasData: dataISO(dd["notasData"]),
      config: {
        tema: tema === "dark" || tema === "light" ? tema : "",
        orcamentoMaximo: centavos(numero(cfg["orcamentoMaximo"], 0, MAX_ORCAMENTO)),
        ocultarAvisos: cfg["ocultarAvisos"] === true,
      },
      atlas: limparChat(dd["atlas"]),
    },
  };
}

// ------------------------------------------------------------
// Aplicar: substituir ou mesclar
// ------------------------------------------------------------
export function gravarTudo(d: DadosBackup): boolean {
  const ok = [
    salvarJSON(STORAGE_KEYS.linhas, d.linhas),
    d.atual ? salvarJSON(STORAGE_KEYS.atual, d.atual) : (remover(STORAGE_KEYS.atual), true),
    salvarJSON(STORAGE_KEYS.historico, d.historico),
    d.notas ? salvar(STORAGE_KEYS.notas, d.notas) : (remover(STORAGE_KEYS.notas), true),
    salvarJSON(STORAGE_KEYS.chat, d.atlas),
    salvarConfig({ orcamentoMaximo: d.config.orcamentoMaximo }),
  ].every(Boolean);
  if (d.notasData) salvar(STORAGE_KEYS.notasData, d.notasData);
  if (d.config.tema) salvar(STORAGE_KEYS.theme, d.config.tema);
  definirAvisosOcultos(d.config.ocultarAvisos);
  avisarDadosAlterados();
  return ok;
}

function chaveLinha(l: ComponenteLinha): string {
  return [
    l.categoria,
    l.marca,
    l.modelo,
    l.loja,
    centavos(l.valor),
    Math.floor(Number(l.quantidade)) || 1,
  ]
    .map((x) => normalizar(x))
    .join("|");
}
function chaveOrcamento(o: OrcamentoSalvo): string {
  return `${(o.linhas || []).map(chaveLinha).join("#")}@${centavos(o.orcamentoMaximo || 0)}`;
}

export interface ResultadoMescla {
  dados: DadosBackup;
  addPecas: number;
  addHist: number;
  notaMudou: boolean;
  avisos: string[];
}

/** Junta o backup com os dados atuais sem duplicar peças nem orçamentos. */
export function mesclar(atual: DadosBackup, novo: DadosBackup): ResultadoMescla {
  const resultado: DadosBackup = JSON.parse(JSON.stringify(atual)) as DadosBackup;
  const avisos: string[] = [];
  const vistas = new Set(resultado.linhas.map(chaveLinha));
  let proximoId = resultado.linhas.reduce((m, l) => Math.max(m, Number(l.id) || 0), 0) + 1;
  let addPecas = 0;
  for (const l of novo.linhas) {
    const k = chaveLinha(l);
    if (vistas.has(k)) continue;
    vistas.add(k);
    resultado.linhas.push({ ...l, id: proximoId++, selecionado: false });
    addPecas++;
  }
  const ids = new Set(resultado.historico.map((h) => h.id));
  const conteudos = new Set(resultado.historico.map(chaveOrcamento));
  let addHist = 0;
  for (const h of novo.historico) {
    const c = chaveOrcamento(h);
    if (ids.has(h.id) || conteudos.has(c)) continue;
    ids.add(h.id);
    conteudos.add(c);
    resultado.historico.push(h);
    addHist++;
  }
  let notaMudou = false;
  const nAtual = (resultado.notas || "").trim();
  const nNova = (novo.notas || "").trim();
  if (nNova && !nAtual.includes(nNova)) {
    let junta = nAtual ? `${nAtual}\n\n--- Nota importada ---\n${nNova}` : nNova;
    if (junta.length > LIMITE_NOTAS) {
      junta = junta.slice(0, LIMITE_NOTAS);
      avisos.push("As notas juntas passaram de 3.000 caracteres; o final foi cortado.");
    }
    resultado.notas = junta;
    notaMudou = true;
  }
  if (!resultado.config.orcamentoMaximo && novo.config.orcamentoMaximo)
    resultado.config.orcamentoMaximo = novo.config.orcamentoMaximo;
  if (!resultado.atual && novo.atual) resultado.atual = novo.atual;
  resultado.config.tema = "";
  return { dados: resultado, addPecas, addHist, notaMudou, avisos };
}

/** Apaga todos os dados do site neste navegador. */
export function apagarTudo(): void {
  for (const k of Object.values(STORAGE_KEYS)) remover(k);
  // Tabela vazia (sem isso o Início voltaria a mostrar as peças de exemplo)
  salvarJSON(STORAGE_KEYS.linhas, []);
  avisarDadosAlterados();
}
