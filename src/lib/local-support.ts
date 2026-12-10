// ============================================================
// ATLAS — assistente local do PC Orçamento
// Conversa por palavras-chave: entende intenções, sinônimos e erros de
// digitação, lembra o seu nome, explica como usar o site e responde com
// os dados do orçamento salvo neste navegador.
// Sem API, sem IA externa, sem internet. Nunca inventa resposta.
// ============================================================
import {
  HELP_QUESTIONS,
  PEDIDO_IA_FECHO,
  PEDIDO_IA_INTRO,
  PEDIDO_IA_ITENS,
} from "./support-content";
import { distancia, normalizar, parecido } from "./texto";
import {
  LIMITE_NOTAS,
  calcularTotalLinhas,
  centavos,
  formatarMoedaBRL,
  urlValida,
  type ComponenteLinha,
} from "./orcamento";
import { ROTULO, analisarCompat, ordenarAvisos, socketPorModeloCPU } from "./compat";
import { STORAGE_KEYS, ler, lerConfig, lerJSON, remover, salvar } from "./storage";

export function normalizeText(text: string) {
  return normalizar(text);
}

const PALAVRAS_FRACAS = [
  "escolher",
  "pecas",
  "componentes",
  "montagem",
  "montar",
  "gamer",
  "trabalho",
  "orcamento",
  "ajuda",
  "funciona",
];

export function findSupportArticle(text: string, topic = "Tudo") {
  const query = normalizeText(text);
  const words = query.split(" ").filter(Boolean);
  const set = new Set(words);
  // erro leve de digitação em palavras de 6+ letras ("memoira" → "memoria")
  const temPalavra = (k: string) =>
    set.has(k) || (k.length >= 6 && words.some((w) => w.length >= 6 && distancia(w, k, 1) <= 1));
  const ranked = HELP_QUESTIONS.map((article) => ({
    article,
    score: article.keywords.reduce((sum, keyword) => {
      const normalized = normalizeText(keyword);
      if (normalized.includes(" ")) return sum + (` ${query} `.includes(` ${normalized} `) ? 5 : 0);
      if (!temPalavra(normalized)) return sum;
      return sum + (PALAVRAS_FRACAS.includes(normalized) ? 1 : 2);
    }, 0),
  }))
    .filter((item) => item.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score || Number(b.article.topic === topic) - Number(a.article.topic === topic),
    );
  return ranked[0]?.article;
}

type Turn = { role: string; content: string };

export function resolveSupportQuery(text: string, history: Turn[] = []): string {
  let query = normalizeText(text);
  if (
    !findSupportArticle(query) &&
    /^(e |como |onde |isso|ele|ela|pode)/.test(query) &&
    query.split(" ").length < 6
  ) {
    const previous = history.filter((m) => m.role === "user").at(-1);
    if (previous) query += " " + normalizeText(previous.content);
  }
  return query;
}

// ------------------------------------------------------------
// Nome da pessoa (fica só neste navegador)
// ------------------------------------------------------------
const CHAVE_NOME = "orcamento_pc_atlas_nome";

export function nomeUsuario(): string {
  return (ler(CHAVE_NOME) ?? "").slice(0, 30);
}

function capitalizar(n: string) {
  return n
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join(" ");
}

/** Pega "meu nome é Ana", "me chamo Ana", "pode me chamar de Ana" do texto ORIGINAL. */
function nomeInformado(original: string): string | null {
  const m =
    /(?:meu nome (?:é|e)|me chamo|pode me chamar de|sou o|sou a)\s+([A-Za-zÀ-ÿ]{2,20}(?:\s+[A-Za-zÀ-ÿ]{2,20})?)/i.exec(
      original,
    );
  if (!m?.[1]) return null;
  const nome = m[1].trim();
  // evita "sou a favor", "sou o dono" etc. em frases longas
  if (/^(favor|dono|dona|um|uma|novo|nova)$/i.test(nome.split(" ")[0] ?? "")) return null;
  return capitalizar(nome);
}

function saudacaoHorario() {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

// ------------------------------------------------------------
// Intenções (palavras-chave → resposta)
// ------------------------------------------------------------
type Intencao =
  | "comoUsar"
  | "paginas"
  | "exportar"
  | "adicionar"
  | "confirmar"
  | "historico"
  | "notasUso"
  | "tema"
  | "privacidade"
  | "apagarDados"
  | "resumo"
  | "faltando"
  | "total"
  | "maisCara"
  | "barato"
  | "orcamento"
  | "compat"
  | "garantia"
  | "loja"
  | "notas";

const INTENCOES: { id: Intencao; p: string[] }[] = [
  {
    id: "comoUsar",
    p: [
      "como usa",
      "como usar",
      "como uso",
      "como funciona o site",
      "como funciona isso",
      "como mexe",
      "como mexer",
      "usar o site",
      "passo a passo",
      "tutorial",
      "primeiros passos",
      "por onde comeco",
      "por onde começar",
      "por onde comecar",
      "me ensina",
      "me explica o site",
      "tour",
      "guia",
    ],
  },
  {
    id: "paginas",
    p: [
      "paginas",
      "cada pagina",
      "quais paginas",
      "pagina detalhes",
      "pagina inicio",
      "pagina historico",
      "o que tem no site",
      "para que serve o site",
      "menu do site",
    ],
  },
  {
    id: "exportar",
    p: [
      "exportar",
      "exporto",
      "baixar pdf",
      "baixo o pdf",
      "gerar pdf",
      "gero o pdf",
      "salvar pdf",
      "imprimir",
      "baixar txt",
      "como baixo",
      "visualizar pdf",
      "copiar texto",
      "pdf",
      "txt",
    ],
  },
  {
    id: "adicionar",
    p: [
      "adicionar peca",
      "adiciono",
      "adicionar linha",
      "cadastrar peca",
      "colocar peca",
      "incluir peca",
      "nova peca",
      "inserir peca",
    ],
  },
  {
    id: "confirmar",
    p: ["confirmar", "enviar para detalhes", "mandar para detalhes", "salvar orcamento"],
  },
  {
    id: "historico",
    p: ["historico", "recuperar", "orcamento antigo", "orcamentos salvos", "comparar orcamentos"],
  },
  { id: "notasUso", p: ["bloco de notas", "como anoto", "anotacao", "anotacoes", "anotar"] },
  { id: "tema", p: ["tema", "modo escuro", "modo claro", "dark mode", "tema escuro"] },
  {
    id: "privacidade",
    p: [
      "meus dados",
      "onde ficam",
      "privacidade",
      "seguro",
      "e seguro",
      "servidor",
      "internet",
      "offline",
      "outro aparelho",
      "outro computador",
    ],
  },
  {
    id: "apagarDados",
    p: ["apagar tudo", "apagar meus dados", "zerar tudo", "resetar", "limpar tudo"],
  },
  {
    id: "resumo",
    p: [
      "resumo",
      "resume",
      "como esta meu orcamento",
      "como ta meu orcamento",
      "visao geral",
      "meu orcamento",
    ],
  },
  {
    id: "faltando",
    p: [
      "falta alguma peca",
      "falta peca",
      "esqueci alguma",
      "esqueci alguma peca",
      "o que falta comprar",
      "pecas faltando",
      "esta completo",
      "ta completo",
      "build completa",
    ],
  },
  {
    id: "total",
    p: [
      "total",
      "quanto custa",
      "quanto custam",
      "quanto ta",
      "quanto esta",
      "quanto deu",
      "quanto fica",
      "quanto vai",
      "soma",
      "somar",
      "custa",
      "custo",
      "gastei",
      "valor total",
    ],
  },
  {
    id: "maisCara",
    p: ["mais cara", "mais caro", "peca mais cara", "maior valor", "mais pesada no bolso"],
  },
  {
    id: "barato",
    p: ["mais barata", "mais barato", "economizar", "economia", "baratear", "reduzir custo"],
  },
  {
    id: "orcamento",
    p: [
      "teto",
      "quanto falta",
      "falta",
      "faltam",
      "sobrou",
      "sobra",
      "passou",
      "estourou",
      "estourei",
      "cabe no orcamento",
      "dentro do orcamento",
    ],
  },
  {
    id: "compat",
    p: [
      "compativel",
      "compativeis",
      "tudo compativel",
      "serve",
      "servem",
      "roda com",
      "combina",
      "combinam",
      "funciona com",
      "encaixa",
      "da certo",
      "meu pc",
      "minha build",
    ],
  },
  { id: "garantia", p: ["garantia", "garantias", "sem garantia"] },
  { id: "loja", p: ["sem loja", "onde comprar", "sem link", "quais lojas", "links"] },
  { id: "notas", p: ["minha nota", "minhas notas", "quantos caracteres"] },
];

const AMBIGUAS: Record<string, string[]> = {
  placa: ["Como escolher a placa de vídeo?", "O que é o socket do processador?"],
  quanto: ["Quanto custa tudo?", "Quanto falta para o meu orçamento?"],
  qual: [
    "Qual a peça mais cara?",
    "Qual potência de fonte eu preciso?",
    "DDR4 ou DDR5: qual memória usar?",
  ],
  como: ["Como usar o site?", "Como baixar o PDF?", "Como duplicar ou excluir uma linha?"],
  pc: ["Quanto custa tudo?", "Está tudo compatível?", "Montar um PC com R$ 5.000"],
  peca: ["Qual a peça mais cara?", "Falta alguma peça?", "Está tudo compatível?"],
  pecas: ["Qual a peça mais cara?", "Falta alguma peça?", "Está tudo compatível?"],
  processador: ["O que é o socket do processador?", "Como escolher processador e placa-mãe?"],
  cpu: ["O que é o socket do processador?", "Como escolher processador e placa-mãe?"],
  memoria: ["DDR4 ou DDR5: qual memória usar?", "Quanto de memória RAM eu preciso?"],
  ram: ["DDR4 ou DDR5: qual memória usar?", "Quanto de memória RAM eu preciso?"],
  fonte: ["Qual potência de fonte eu preciso?", "Como escolher a fonte?"],
  site: ["Como usar o site?", "Para que serve cada página?", "Meus dados ficam salvos onde?"],
  ajuda: ["Como usar o site?", "O que você sabe fazer?", "Está tudo compatível?"],
};

export const ATLAS_SUGESTOES = [
  "Como usar o site?",
  "Quanto custa tudo?",
  "Está tudo compatível?",
  "Falta alguma peça?",
];

const RE_SOCKET = /\b(am ?[45]|lga ?(1151|1200|1700|1851))\b/;

export function detectarIntencoes(texto: string): Intencao[] {
  const n = normalizeText(texto);
  const tokens = n ? n.split(" ") : [];
  const achadas: { id: Intencao; pontos: number }[] = [];
  for (const it of INTENCOES) {
    let pontos = 0;
    for (const chave of it.p) {
      if (chave.includes(" ")) {
        if (` ${n} `.includes(` ${normalizar(chave)} `)) pontos += 2;
      } else if (
        tokens.some(
          (t) => t === chave || (chave.length >= 5 && t.length >= 5 && parecido(t, chave)),
        )
      ) {
        pontos += 1;
      }
    }
    if (pontos) achadas.push({ id: it.id, pontos });
  }
  let ids = achadas.sort((a, b) => b.pontos - a.pontos).map((a) => a.id);
  // "quanto custa a mais cara" → só mais cara
  if (ids.includes("maisCara")) ids = ids.filter((i) => i !== "total");
  // "como usar o site" não é pedido de total/resumo
  if (ids.includes("comoUsar")) ids = ids.filter((i) => !["resumo", "exportar"].includes(i));
  // "falta alguma peça" ≠ "quanto falta"
  if (ids.includes("faltando")) ids = ids.filter((i) => i !== "orcamento");
  // "limpar tudo" do site ≠ conversa
  if (ids.includes("apagarDados")) ids = ids.filter((i) => i !== "total");
  // "serve com AM4?" já é compatibilidade
  if (
    RE_SOCKET.test(n) &&
    /\b(serve|servem|encaixa|compativel|funciona|roda|aceita)\b/.test(n) &&
    !ids.includes("compat")
  )
    ids.push("compat");
  return ids;
}

// ------------------------------------------------------------
// Dados do orçamento atual (página Início)
// ------------------------------------------------------------
interface Dados {
  linhas: ComponenteLinha[];
  sel: ComponenteLinha[];
  base: ComponenteLinha[];
  total: number;
  totalTudo: number;
  orc: number;
}

function dados(): Dados {
  const bruto = lerJSON<unknown>(STORAGE_KEYS.linhas, []);
  const linhas = (Array.isArray(bruto) ? bruto : []).filter(
    (l): l is ComponenteLinha => !!l && typeof l === "object",
  );
  const sel = linhas.filter((l) => l.selecionado);
  return {
    linhas,
    sel,
    base: sel.length ? sel : linhas,
    total: calcularTotalLinhas(sel),
    totalTudo: calcularTotalLinhas(linhas),
    orc: centavos(lerConfig().orcamentoMaximo),
  };
}

const subtotal = (l: ComponenteLinha) =>
  centavos((Number(l.valor) || 0) * (Math.floor(Number(l.quantidade)) || 1));

function nome(l: ComponenteLinha) {
  const n = [l.marca, l.modelo].filter(Boolean).join(" ").trim();
  return `${l.categoria ? `${l.categoria}: ` : ""}${n || "sem nome"}`;
}

const SEM_DADOS =
  "Ainda não há peças cadastradas no Início. Clique em **Adicionar Linha** e cadastre as peças para eu calcular com os seus dados.";

// Peças essenciais de um PC (categoria normalizada → nome amigável)
const ESSENCIAIS: { re: RegExp; nome: string }[] = [
  { re: /processador|cpu/, nome: "Processador" },
  { re: /placa ?mae|motherboard/, nome: "Placa-mãe" },
  { re: /memoria|ram/, nome: "Memória RAM" },
  { re: /ssd|hd|nvme|armazenamento/, nome: "Armazenamento (SSD)" },
  { re: /fonte|psu/, nome: "Fonte" },
  { re: /gabinete|case/, nome: "Gabinete" },
];

const R: Record<Intencao, (d: Dados, n: string) => string> = {
  comoUsar: () =>
    [
      "Claro! Usar o PC Orçamento é simples:",
      "- **1. Cadastre as peças:** no **Início**, clique em **Adicionar Linha** e preencha categoria, marca, modelo, compatibilidade (ex.: AM4, DDR4, 650W), loja, valor e quantidade.",
      "- **2. Defina o teto:** preencha **Orçamento Máximo** para ver quanto sobra ou falta.",
      "- **3. Marque as peças:** o total soma só as peças com a caixinha marcada.",
      "- **4. Confira a compatibilidade:** ícones na coluna # avisam problemas de socket, memória e fonte.",
      "- **5. Confirme:** **Confirmar e enviar para Detalhes** revisa tudo e salva no **Histórico**.",
      "- **6. Exporte:** na barra **Exportar**, escolha **PDF** ou **TXT** e clique em **Visualizar** ou **Baixar**.",
      "",
      'Quer que eu explique alguma etapa? É só perguntar, por exemplo: "como exporto o PDF?".',
    ].join("\n"),
  paginas: () =>
    [
      "O site tem estas páginas (menu no topo):",
      "- **Início:** editor das peças, orçamento máximo e total.",
      "- **Detalhes:** revisão das peças confirmadas, painel de compatibilidade com filtros e exportação.",
      "- **Histórico:** orçamentos salvos para comparar, recuperar ou exportar.",
      `- **Notas:** bloco de anotações com até ${LIMITE_NOTAS.toLocaleString("pt-BR")} caracteres.`,
      "- **FAQ:** perguntas frequentes com busca.",
      "- **Sobre:** o que o site faz e os créditos.",
      "E eu, o Atlas, fico aqui no canto em todas as páginas.",
    ].join("\n"),
  exportar: () =>
    [
      "Para exportar:",
      "- Marque as peças (no Início ou em Detalhes) ou os orçamentos no Histórico.",
      "- Na barra **Exportar**, escolha o formato: **PDF** ou **TXT**.",
      "- Clique em **Visualizar** para conferir antes, ou em **Baixar PDF** / **Baixar TXT** para salvar direto.",
      "- Em Notas, o ícone de copiar coloca o texto na área de transferência.",
      "O PDF traz resumo, avisos de compatibilidade, um cartão por peça, o total e os créditos no final.",
    ].join("\n"),
  adicionar: () =>
    "No **Início**, clique em **Adicionar Linha**. Preencha categoria, marca, modelo, compatibilidade, loja, valor e quantidade. Dica: escreva o socket ou chipset (AM4, B550, LGA1700), o tipo de memória (DDR4/DDR5) e a potência da fonte (650W) para a verificação de compatibilidade funcionar melhor.",
  confirmar: () =>
    "Marque as peças desejadas no **Início** e clique em **Confirmar e enviar para Detalhes**. Os campos obrigatórios (categoria, marca, modelo, compatibilidade, loja e quantidade) precisam estar preenchidos. O orçamento confirmado também vai para o **Histórico**.",
  historico: () =>
    "No **Histórico** ficam os orçamentos confirmados. Você pode ver cada um, marcar vários para exportar juntos (PDF ou TXT) ou clicar em **Recuperar** para voltar as peças ao Início.",
  notasUso: () =>
    `A página **Notas** é um bloco de anotações com salvamento automático e até ${LIMITE_NOTAS.toLocaleString("pt-BR")} caracteres. O contador muda de cor perto do limite, e você pode exportar as notas em PDF ou TXT.`,
  tema: () =>
    "Use o botão **Escuro/Claro** no topo do site. A escolha fica salva neste navegador e não apaga nenhum dado.",
  privacidade: () =>
    "Tudo fica **somente neste navegador** (localStorage): peças, histórico, notas e esta conversa. Não há conta, servidor ou envio pela internet. Por isso, os dados não passam sozinhos para outro aparelho: para levar o orçamento, baixe o **PDF** ou o **TXT** na barra Exportar.",
  apagarDados: () =>
    "Para apagar: **Limpar Tudo** no Início remove as peças; no **Histórico** você exclui orçamentos; em **Notas** use **Excluir**; a lixeira aqui no chat apaga a conversa. Para zerar tudo de uma vez, limpe os dados deste site nas configurações do navegador. Não dá para desfazer, então baixe o PDF antes se quiser guardar.",
  resumo: (d) => {
    if (!d.linhas.length) return SEM_DADOS;
    const partes = [
      `**Resumo do seu orçamento:**`,
      `- Peças cadastradas: ${d.linhas.length} (${d.sel.length} marcadas)`,
      `- Total das marcadas: **${formatarMoedaBRL(d.total)}**`,
    ];
    if (d.orc) {
      const dif = centavos(d.orc - d.total);
      partes.push(
        `- Orçamento máximo: ${formatarMoedaBRL(d.orc)} → ${dif >= 0 ? `sobram **${formatarMoedaBRL(dif)}**` : `passou **${formatarMoedaBRL(-dif)}**`}`,
      );
    } else partes.push("- Orçamento máximo: não definido");
    const ruins = analisarCompat(d.base).filter((a) => a.nivel === "atencao").length;
    partes.push(
      ruins
        ? `- Compatibilidade: **${ruins} alerta(s) de atenção** (pergunte "está tudo compatível?")`
        : "- Compatibilidade: nenhum alerta grave",
    );
    return partes.join("\n");
  },
  faltando: (d) => {
    if (!d.linhas.length) return SEM_DADOS;
    const cats = d.linhas.map((l) => normalizar(l.categoria));
    const faltam = ESSENCIAIS.filter((e) => !cats.some((c) => e.re.test(c))).map((e) => e.nome);
    const temGPU = cats.some((c) => /placa de video|gpu/.test(c));
    const cpu = d.linhas.find((l) => /processador|cpu/.test(normalizar(l.categoria)));
    const cpuSemVideo = cpu && /\b\d{4,5}f\b/.test(normalizar(cpu.modelo));
    let t = faltam.length
      ? `Para um PC completo, ainda faltam: **${faltam.join(", ")}**.`
      : "Você já tem todas as peças essenciais (processador, placa-mãe, memória, armazenamento, fonte e gabinete).";
    if (!temGPU)
      t += cpuSemVideo
        ? "\nAtenção: seu processador termina em **F** (sem vídeo integrado), então você **precisa de placa de vídeo**."
        : "\nSem placa de vídeo: confira se o processador tem vídeo integrado (ex.: Ryzen com G, Intel sem F).";
    if (!cats.some((c) => /cooler|refrigeracao|water/.test(c)))
      t +=
        "\nCooler: alguns processadores já vêm com cooler na caixa; os de final K/X geralmente não.";
    return t;
  },
  total: (d) => {
    if (!d.linhas.length) return SEM_DADOS;
    let t = `**Total das peças marcadas: ${formatarMoedaBRL(d.total)}** (${d.sel.length} de ${d.linhas.length} peças).`;
    if (!d.sel.length)
      t += `\nNenhuma peça está marcada, por isso o total é R$ 0,00. Marcando todas, o total fica ${formatarMoedaBRL(d.totalTudo)}.`;
    else if (d.sel.length < d.linhas.length)
      t += `\nSomando todas as peças cadastradas: ${formatarMoedaBRL(d.totalTudo)}.`;
    return t;
  },
  maisCara: (d) => {
    if (!d.linhas.length) return SEM_DADOS;
    const p = [...d.base].sort((a, b) => subtotal(b) - subtotal(a))[0]!;
    const tot = calcularTotalLinhas(d.base);
    return `A peça mais cara${d.sel.length ? " entre as marcadas" : ""} é **${nome(p)}**: ${formatarMoedaBRL(subtotal(p))}${tot > 0 ? ` (${Math.round((subtotal(p) / tot) * 100)}% do total).` : "."}`;
  },
  barato: (d) => {
    let t =
      'Dicas para economizar: compare a mesma peça em várias lojas, use a coluna Prioridade para adiar o que é "Futuro Upgrade" e prefira processadores com cooler incluso.';
    if (d.linhas.length) {
      const p = [...d.base].sort((a, b) => subtotal(a) - subtotal(b))[0]!;
      t = `A peça mais barata${d.sel.length ? " entre as marcadas" : ""} é **${nome(p)}**: ${formatarMoedaBRL(subtotal(p))}.\n${t}`;
    }
    return t;
  },
  orcamento: (d) => {
    if (!d.orc)
      return `Você ainda não definiu o orçamento máximo. Preencha o campo **Orçamento Máximo** no Início${d.linhas.length ? ` (total marcado hoje: ${formatarMoedaBRL(d.total)}).` : "."}`;
    const dif = centavos(d.orc - d.total);
    if (dif >= 0)
      return `Seu orçamento máximo é ${formatarMoedaBRL(d.orc)}. Com as peças marcadas (${formatarMoedaBRL(d.total)}), **ainda sobram ${formatarMoedaBRL(dif)}**.`;
    return `Seu orçamento máximo é ${formatarMoedaBRL(d.orc)} e as peças marcadas somam ${formatarMoedaBRL(d.total)}: **passou ${formatarMoedaBRL(-dif)}**. Veja a peça mais cara ou adie itens de prioridade baixa.`;
  },
  compat: (d, n) => {
    const partes: string[] = [];
    const sk = RE_SOCKET.exec(n);
    if (sk) partes.push(respostaSocket(sk[0].replace(/\s/g, "").toUpperCase(), d));
    if (!d.linhas.length) {
      partes.push(SEM_DADOS);
      return partes.join("\n\n");
    }
    const avisos = ordenarAvisos(analisarCompat(d.base));
    const ruins = avisos.filter((a) => a.nivel !== "ok");
    if (!avisos.length)
      partes.push(
        "Não encontrei nada para verificar. Cadastre processador, placa-mãe, memória e fonte com socket ou chipset (ex.: AM4, B550), tipo de memória (DDR4/DDR5) e potência (ex.: 650W).",
      );
    else if (!ruins.length)
      partes.push(
        `Pela verificação básica, **está tudo ok**:\n${avisos.map((a) => `- ${a.mensagem}`).join("\n")}`,
      );
    else
      partes.push(
        `Verificação básica ${d.sel.length ? "das peças marcadas" : "de todas as peças"}:\n${avisos.map((a) => `- **${ROTULO[a.nivel]}:** ${a.mensagem}`).join("\n")}`,
      );
    partes.push(
      "Em **Detalhes** você filtra os avisos por nível e palavra-chave. Confirme sempre no site do fabricante.",
    );
    return partes.join("\n\n");
  },
  garantia: (d) => {
    if (!d.linhas.length) return SEM_DADOS;
    const sem = d.linhas.filter((l) => !String(l.garantia || "").trim());
    if (!sem.length) return "Todas as peças têm garantia preenchida.";
    return `${sem.length} peça(s) sem garantia informada:\n${sem
      .slice(0, 10)
      .map((l) => `- ${nome(l)}`)
      .join("\n")}${sem.length > 10 ? "\n- …" : ""}\nPreencha a coluna Garantia (ex.: 12 meses).`;
  },
  loja: (d) => {
    if (!d.linhas.length) return SEM_DADOS;
    const semLoja = d.linhas.filter((l) => !String(l.loja || "").trim());
    const semLink = d.linhas.filter((l) => !urlValida(l.link));
    let t = semLoja.length
      ? `${semLoja.length} peça(s) sem loja:\n${semLoja
          .slice(0, 8)
          .map((l) => `- ${nome(l)}`)
          .join("\n")}`
      : "Todas as peças têm loja informada.";
    if (semLink.length)
      t += `\n${semLink.length} peça(s) sem link válido (o link aparece clicável no PDF).`;
    return t;
  },
  notas: () => {
    const n = ler(STORAGE_KEYS.notas) ?? "";
    return `Na página Notas você escreve até ${LIMITE_NOTAS.toLocaleString("pt-BR")} caracteres, com contador e salvamento automático.${n.trim() ? `\nSua nota atual tem ${n.length} caracteres.` : "\nVocê ainda não tem nota salva."}`;
  },
};

function respostaSocket(sk: string, d: Dados): string {
  const base: Record<string, string> = {
    AM4: "AM4 aceita Ryzen das séries 1000 a 5000 (ex.: Ryzen 5 5600, Ryzen 7 5700X) e usa memória DDR4. Chipsets: A520, B450, B550, X570.",
    AM5: "AM5 aceita Ryzen 7000, 8000 e 9000 e usa memória DDR5. Chipsets: A620, B650, X670, B850, X870.",
    LGA1700:
      "LGA1700 aceita Intel Core de 12ª a 14ª geração; há placas DDR4 e DDR5. Chipsets: H610, B660, B760, Z690, Z790.",
    LGA1851: "LGA1851 aceita Intel Core Ultra 200 e usa DDR5. Chipsets: B860, Z890.",
    LGA1200:
      "LGA1200 aceita Intel Core de 10ª e 11ª geração, com DDR4. Chipsets: H510, B560, Z590.",
    LGA1151: "LGA1151 aceita Intel Core de 6ª a 9ª geração (com variações de chipset), com DDR4.",
  };
  let t = base[sk] ?? "";
  const cpu = d.linhas.find((l) => /processador|cpu/.test(normalizar(l.categoria)));
  if (cpu) {
    const txt = normalizar([cpu.categoria, cpu.marca, cpu.modelo, cpu.compatibilidade].join(" "));
    const m = RE_SOCKET.exec(txt);
    const meu = m ? m[0].replace(/\s/g, "").toUpperCase() : socketPorModeloCPU(txt);
    if (meu)
      t += `\nSeu processador (${nome(cpu)}) usa ${meu}, ${meu === sk ? `então **serve** em placa ${sk}.` : `então **não encaixa** em placa ${sk}.`}`;
    else
      t += `\nNão consegui identificar o socket do seu processador (${nome(cpu)}). Informe-o em Compatibilidade.`;
  }
  return t;
}

// ------------------------------------------------------------
// Sugestão de divisão de orçamento ("montar um PC com 5 mil")
// ------------------------------------------------------------
function valorNoTexto(n: string): number {
  const m = /\b(\d{1,3}(?:[ .]\d{3})+|\d+)(?: ?(mil|k))?\b/.exec(n.replace(/r ?\$/g, ""));
  if (!m?.[1]) return 0;
  let v = parseInt(m[1].replace(/[ .]/g, ""), 10);
  if (m[2]) v *= 1000;
  return v;
}

function sugestaoMontagem(n: string, original: string): string | null {
  if (!/\b(montar|monto|montagem|build|pc|computador|setup)\b/.test(n)) return null;
  // Precisa de sinal de dinheiro, para não confundir "RTX 4060" com valor
  if (!/\b(reais|mil|k|gastar|investir|orcamento de|ate)\b/.test(n) && !/r\$/i.test(original))
    return null;
  const v = valorNoTexto(n);
  if (v < 1500 || v > 100000) return null;
  const uso = /\b(edicao|editar|render|trabalho|programar|programacao|streaming|stream)\b/.test(n)
    ? "trabalho"
    : /\b(escritorio|estudo|estudar|basico|simples|faculdade|escola)\b/.test(n)
      ? "basico"
      : "jogos";
  const divisao: Record<string, [string, number][]> = {
    jogos: [
      ["Placa de vídeo", 0.36],
      ["Processador", 0.18],
      ["Placa-mãe", 0.11],
      ["Memória RAM", 0.08],
      ["SSD", 0.07],
      ["Fonte", 0.09],
      ["Gabinete", 0.07],
      ["Cooler", 0.04],
    ],
    trabalho: [
      ["Processador", 0.26],
      ["Placa de vídeo", 0.22],
      ["Memória RAM", 0.12],
      ["Placa-mãe", 0.12],
      ["SSD", 0.1],
      ["Fonte", 0.08],
      ["Gabinete", 0.06],
      ["Cooler", 0.04],
    ],
    basico: [
      ["Processador (com vídeo integrado)", 0.3],
      ["Placa-mãe", 0.18],
      ["Memória RAM", 0.15],
      ["SSD", 0.15],
      ["Fonte", 0.1],
      ["Gabinete", 0.12],
    ],
  };
  const plataforma =
    v < 3500
      ? "Nessa faixa, a plataforma **AM4 com DDR4** costuma render mais (ex.: Ryzen 5 5600 ou 5600G)."
      : v < 7000
        ? "Nessa faixa, **AM4 (DDR4)** ainda é econômica e **AM5 (DDR5)** permite upgrades futuros."
        : "Nessa faixa, vale mirar **AM5 com DDR5** ou **Intel LGA1700/1851** pensando em upgrades.";
  const rotulo = { jogos: "jogos", trabalho: "trabalho/edição", basico: "uso básico" }[uso];
  return [
    `Sugestão de divisão para um PC de **${formatarMoedaBRL(v)}** focado em **${rotulo}**:`,
    ...(divisao[uso] ?? []).map(
      ([p, f]) => `- ${p}: ~${formatarMoedaBRL(Math.round(v * f))} (${Math.round(f * 100)}%)`,
    ),
    "",
    plataforma,
    "É uma referência geral: preços mudam bastante. Cadastre as peças no Início e eu confiro total e compatibilidade para você.",
  ].join("\n");
}

// ------------------------------------------------------------
// Conversa (cumprimentos, quem sou, ajuda)
// ------------------------------------------------------------
function conversa(q: string, original: string): RespostaAtlas | null {
  const palavras = q.split(" ");
  const nomeAtual = nomeUsuario();
  const chamar = nomeAtual ? `, ${nomeAtual}` : "";

  const novoNome = nomeInformado(original);
  if (novoNome) {
    salvar(CHAVE_NOME, novoNome);
    return {
      texto: `Prazer, **${novoNome}**! Vou lembrar do seu nome neste navegador. Em que posso ajudar no seu PC?`,
      opcoes: ATLAS_SUGESTOES,
    };
  }
  if (/\b(esquece|esqueca|apaga|apague) (meu nome|o meu nome)\b/.test(q)) {
    remover(CHAVE_NOME);
    return { texto: "Pronto, esqueci seu nome. Pode continuar perguntando!" };
  }
  if (/\b(qual (e )?meu nome|sabe meu nome|lembra (de )?mim)\b/.test(q))
    return {
      texto: nomeAtual
        ? `Seu nome é **${nomeAtual}**. 😊`
        : 'Ainda não sei seu nome. Diga, por exemplo: "meu nome é Ana".',
    };
  if (
    /\b(oi|ola|opa|eai|e ai|salve|hey|bom dia|boa tarde|boa noite)\b/.test(q) &&
    palavras.length < 6 &&
    !detectarIntencoes(q).length
  )
    return {
      texto: `${saudacaoHorario()}${chamar}! Sou o **Atlas**, assistente do PC Orçamento. Posso te mostrar **como usar o site**, conferir **total e compatibilidade** do seu orçamento ou tirar dúvidas de peças. Por onde quer começar?`,
      opcoes: ATLAS_SUGESTOES,
    };
  if (
    /\b(tudo bem|tudo bom|como vai|como voce esta|como vc esta|beleza|blz)\b/.test(q) &&
    palavras.length < 7
  )
    return {
      texto: `Tudo ótimo${chamar}, obrigado por perguntar! Pronto para ajudar no seu PC. Quer ver o resumo do seu orçamento?`,
      opcoes: ["Resumo do meu orçamento", "Como usar o site?", "Está tudo compatível?"],
    };
  if (
    /\b(quem e voce|quem e vc|quem es tu|o que voce e|seu nome|voce e uma ia|voce e um robo|o que voce faz|o que vc faz|o que voce sabe|o que sabe fazer|suas funcoes)\b/.test(
      q,
    )
  )
    return {
      texto: [
        "Sou o **Atlas**, assistente local do PC Orçamento. Funciono **sem internet**, com respostas por palavras-chave, e leio o orçamento salvo neste navegador. Eu sei:",
        "- Explicar **como usar o site** e cada página",
        "- Dizer o **total**, a **peça mais cara**, quanto **sobra ou falta** e o **resumo**",
        "- Conferir **compatibilidade** (socket, chipset, memória, fonte)",
        "- Apontar **peças faltando**, sem garantia ou sem loja",
        '- Sugerir a **divisão de um orçamento** (ex.: "montar PC gamer com 5 mil")',
        "- Tirar dúvidas de **hardware** (RAM, fonte, SSD, placa de vídeo…)",
        "- Montar o **pedido (prompt) para uma IA** revisar o seu PC, já com as suas peças",
      ].join("\n"),
      opcoes: ATLAS_SUGESTOES,
    };
  if (
    /\b(ajuda|help|socorro|menu|opcoes|o que posso perguntar|o que eu pergunto)\b/.test(q) &&
    palavras.length <= 4
  )
    return {
      texto: "Claro! Escolha uma opção ou escreva do seu jeito:",
      opcoes: [...ATLAS_SUGESTOES, "Para que serve cada página?"],
    };
  if (/\b(obrigad[oa]|valeu|vlw|agradeco|brigad[oa])\b/.test(q))
    return {
      texto: `Por nada${chamar}! Se surgir outra dúvida sobre o orçamento ou a montagem, é só chamar.`,
    };
  if (/\b(tchau|ate mais|ate logo|falou|flw|bye)\b/.test(q))
    return {
      texto: `Até mais${chamar}! Seus dados ficam salvos aqui no navegador. Boa montagem! 🖥️`,
    };
  if (
    /\b(legal|show|top|massa|perfeito|otimo|incrivel|gostei|maneiro)\b/.test(q) &&
    palavras.length <= 4
  )
    return {
      texto: "Que bom que ajudou! Quer conferir mais alguma coisa?",
      opcoes: ATLAS_SUGESTOES,
    };
  if (/\b(nao entendi|explica melhor|como assim|nao ficou claro)\b/.test(q))
    return {
      texto: "Sem problema! Me diga com outras palavras ou escolha um assunto:",
      opcoes: [
        "Como usar o site?",
        "Como baixar o PDF?",
        "Está tudo compatível?",
        "Para que serve cada página?",
      ],
    };
  if (/\b(criador|creditos|quem fez|quem criou|feito por|desenvolvedor|autor)\b/.test(q))
    return {
      texto:
        "O PC Orçamento foi desenvolvido por **Pablo Gonçalves Santos**. Os créditos também aparecem no final de todos os PDFs e na página Sobre.",
    };
  if (/\b(limpar|apagar|excluir)\b/.test(q) && /\b(chat|conversa|mensagens)\b/.test(q))
    return {
      texto:
        "Para apagar a conversa, clique no ícone de **lixeira** no topo deste chat e confirme. Isso limpa apenas as mensagens, sem apagar seus orçamentos ou notas.",
    };
  return null;
}

// ------------------------------------------------------------
// Pedido (prompt) pronto para colar numa IA externa
// ------------------------------------------------------------
const RE_IA =
  /\b(ia|ias|inteligencia artificial|chatgpt|chat gpt|gpt|gemini|copilot|claude|deepseek|perplexity|grok|bard)\b/;

/** true se a pessoa quer saber o que escrever/pedir para uma IA. */
export function querPromptIA(q: string): boolean {
  if (/\b(prompt|prompts)\b/.test(q)) return true;
  if (!RE_IA.test(q)) return false;
  return /\b(pedir|peco|pedido|perguntar|pergunto|pergunta|mandar|mando|enviar|envio|escrever|escrevo|digitar|digito|falar|falo|comando|texto|mensagem|colar|colo|analisar|analise|revisar|revisao|avaliar|conferir|usar|uso|como)\b/.test(
    q,
  );
}

export function montarPromptIA(): string {
  const d = dados();
  const pecas = d.base;
  const linhas = pecas.map((l) => {
    const nomeP = [l.marca, l.modelo].filter(Boolean).join(" ").trim() || "sem nome";
    const extra = String(l.compatibilidade || "").trim();
    const qtd = Math.floor(Number(l.quantidade)) || 1;
    return `- ${l.categoria || "Peça"}: ${nomeP}${extra ? ` (${extra})` : ""}${qtd > 1 ? ` x${qtd}` : ""} — ${formatarMoedaBRL(subtotal(l))}`;
  });
  return [
    "Quero montar um PC e preciso de uma revisão técnica antes de comprar.",
    d.orc
      ? `Orçamento máximo: ${formatarMoedaBRL(d.orc)}.`
      : "Orçamento máximo: [informe o valor].",
    "Uso principal: [jogos / trabalho / estudo — descreva os jogos ou programas e a resolução do monitor].",
    "",
    "Peças escolhidas:",
    ...(linhas.length ? linhas : ["[cole aqui a lista das peças ou anexe o PDF do PC Orçamento]"]),
    ...(linhas.length ? [`Total: ${formatarMoedaBRL(calcularTotalLinhas(pecas))}`] : []),
    "",
    PEDIDO_IA_INTRO,
    ...PEDIDO_IA_ITENS.map((t, n) => `${n + 1}. ${t}`),
    PEDIDO_IA_FECHO,
  ].join("\n");
}

function respostaPromptIA(): RespostaAtlas {
  const d = dados();
  const prompt = montarPromptIA();
  return {
    texto: [
      "Para pedir uma revisão a uma IA (ChatGPT, Gemini, Copilot, Claude…):",
      "- **1.** Abra a IA que preferir e cole o pedido abaixo. Use o botão **Copiar pedido para a IA**.",
      `- **2.** ${d.linhas.length ? "Já coloquei as suas peças" : "Cole a lista das suas peças"} no pedido. Se quiser, anexe também o **PDF** (barra Exportar → PDF → Baixar).`,
      "- **3.** Complete o que está entre colchetes, como o uso principal do PC.",
      "- **4.** Confira a resposta no site dos fabricantes antes de comprar: IA também erra.",
      "",
      "**Pedido pronto:**",
      "",
      prompt,
      "",
      "A IA vai testar a compatibilidade e os gargalos: se tudo for compatível ela confirma, mas avisa se alguma peça vai deixar o PC travando ou lento.",
      "Dica: marque **Analisar com IA** no campo Compatível? das peças com dúvida. Elas saem destacadas no PDF.",
    ].join("\n"),
    copiar: prompt,
    opcoes: ["Está tudo compatível?", "Como baixar o PDF?", "Falta alguma peça?"],
  };
}

// ------------------------------------------------------------
// Resposta final
// ------------------------------------------------------------
export interface RespostaAtlas {
  texto: string;
  opcoes?: string[];
  /** texto que o chat oferece copiar com um botão */
  copiar?: string;
}

const NAO_ENTENDI =
  "Ainda não tenho uma resposta cadastrada para essa pergunta. Sou um **assistente local**, não uma IA de conhecimento ilimitado. Posso explicar **como usar o site**, falar do **seu orçamento** (total, peça mais cara, quanto falta, compatibilidade, peças faltando) e tirar dúvidas de **PDF, histórico, notas, processador, placa-mãe, placa de vídeo, fonte, memória, armazenamento e gabinete**. Tente uma destas:";

const TERMOS_GENERICOS = [
  "total",
  "preco",
  "garantia",
  "compativel",
  "compatibilidade",
  "orcamento",
  "limite",
  "teto",
  "saldo",
  "excedente",
  "quantidade",
  "maximo",
  "socket",
  "pdf",
  "exportar",
  "baixar",
  "txt",
  "historico",
  "notas",
  "nota",
  "tema",
  "dados",
];

export function responderAtlas(text: string, topic = "Tudo", history: Turn[] = []): RespostaAtlas {
  const query = resolveSupportQuery(text, history);
  if (!query) return { texto: "Digite uma pergunta. Por exemplo:", opcoes: ATLAS_SUGESTOES };
  const palavras = query.split(" ");

  if (querPromptIA(query)) return respostaPromptIA();

  const papo = conversa(query, text);
  if (papo) return papo;

  const montagem = sugestaoMontagem(query, text);
  if (montagem)
    return { texto: montagem, opcoes: ["Como usar o site?", "Qual potência de fonte eu preciso?"] };

  const d = dados();
  const intencoes = detectarIntencoes(query).slice(0, 3);
  const partes = intencoes.map((id) => R[id](d, query));

  // Artigo da biblioteca (dúvidas de uso e de hardware)
  const article = findSupportArticle(query, topic);
  const aq = article ? normalizar(article.q) : "";
  const artigoRepete =
    !!article &&
    ((intencoes.includes("compat") && /compatibilidade/.test(aq)) ||
      (intencoes.includes("comoUsar") && /como usar o site/.test(aq)) ||
      (intencoes.includes("paginas") && /cada pagina/.test(aq)) ||
      (intencoes.includes("exportar") && /(pdf|exportar)/.test(aq)) ||
      (intencoes.includes("notasUso") && /notas/.test(aq)) ||
      (intencoes.includes("notas") && /notas/.test(aq)) ||
      (intencoes.includes("historico") && /historico|proposta antiga/.test(aq)) ||
      (intencoes.includes("tema") && /tema/.test(aq)) ||
      (intencoes.includes("privacidade") && /(ficam|aparelho)/.test(aq)) ||
      (intencoes.includes("apagarDados") && /apagar/.test(aq)));
  if (
    article &&
    !artigoRepete &&
    (!partes.length ||
      article.keywords.some((k) => {
        const nk = normalizar(k);
        return nk.length >= 3 && !TERMOS_GENERICOS.includes(nk) && ` ${query} `.includes(` ${nk} `);
      }))
  ) {
    partes.push(`**${article.q}**\n\n${article.a}`);
  }

  if (partes.length) return { texto: partes.join("\n\n---\n\n") };

  if (topic !== "Tudo") {
    const sobre = HELP_QUESTIONS.find((q) => q.topic === topic);
    if (sobre && palavras.length <= 3)
      return {
        texto: `Sobre **${topic}**:\n\n${sobre.a}\n\nSe essa não for sua dúvida, diga qual etapa você quer entender.`,
      };
  }

  // Pista solta e curta: pede esclarecimento com opções clicáveis
  if (palavras.length <= 2) {
    const pista = palavras.find((t) => AMBIGUAS[t]);
    if (pista) return { texto: "Você quis dizer:", opcoes: AMBIGUAS[pista] ?? ATLAS_SUGESTOES };
  }

  return { texto: NAO_ENTENDI, opcoes: ATLAS_SUGESTOES };
}

/** Compatibilidade com o código antigo: só o texto da resposta. */
export function localSupportReply(text: string, topic: string, history: Turn[] = []): string {
  return responderAtlas(text, topic, history).texto;
}
