// ============================================================
// ATLAS — assistente local do PC Orçamento
// Entende a pessoa por intenções, sinônimos e tolerância a erros de
// digitação. Usa os dados do orçamento salvo neste navegador.
// Sem API, sem IA externa, sem internet. Nunca inventa resposta.
// ============================================================
import { HELP_QUESTIONS } from "./support-content";
import { distancia, normalizar, parecido } from "./texto";
import {
  calcularTotalLinhas,
  centavos,
  formatarMoedaBRL,
  urlValida,
  type ComponenteLinha,
} from "./orcamento";
import { ROTULO, analisarCompat, ordenarAvisos, socketPorModeloCPU } from "./compat";
import { STORAGE_KEYS, ler, lerConfig, lerJSON } from "./storage";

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
// Intenções que usam os dados do orçamento
// ------------------------------------------------------------
type Intencao =
  | "total"
  | "maisCara"
  | "barato"
  | "orcamento"
  | "compat"
  | "garantia"
  | "loja"
  | "notas"
  | "backup";

const INTENCOES: { id: Intencao; p: string[] }[] = [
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
  { id: "backup", p: ["ultimo backup", "fiz backup", "meu backup"] },
];

const AMBIGUAS: Record<string, string[]> = {
  placa: ["Como escolher a placa de vídeo?", "O que é o socket do processador?"],
  quanto: ["Quanto custa tudo?", "Quanto falta para o meu orçamento?"],
  qual: [
    "Qual a peça mais cara?",
    "Qual potência de fonte eu preciso?",
    "DDR4 ou DDR5: qual memória usar?",
  ],
  como: [
    "Como baixar um PDF ou gerar um texto?",
    "Como fazer backup dos meus dados?",
    "Como duplicar ou excluir uma linha?",
  ],
  pc: ["Quanto custa tudo?", "Está tudo compatível?", "O que é gargalo?"],
  peca: ["Qual a peça mais cara?", "Quais peças estão sem garantia?", "Está tudo compatível?"],
  pecas: ["Qual a peça mais cara?", "Quais peças estão sem garantia?", "Está tudo compatível?"],
  processador: ["O que é o socket do processador?", "Como escolher processador e placa-mãe?"],
  cpu: ["O que é o socket do processador?", "Como escolher processador e placa-mãe?"],
  memoria: ["DDR4 ou DDR5: qual memória usar?", "Quanto de memória RAM eu preciso?"],
  ram: ["DDR4 ou DDR5: qual memória usar?", "Quanto de memória RAM eu preciso?"],
  fonte: ["Qual potência de fonte eu preciso?", "Como escolher a fonte?"],
};

export const ATLAS_SUGESTOES = [
  "Quanto custa tudo?",
  "Está tudo compatível?",
  "Qual a peça mais cara?",
  "Como fazer backup dos meus dados?",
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
        if (` ${n} `.includes(` ${chave} `)) pontos += 2;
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
  "Ainda não há peças cadastradas no Início. Adicione peças para eu calcular com os seus dados.";

const R: Record<Intencao, (d: Dados, n: string) => string> = {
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
        "Não encontrei nada para verificar. Cadastre processador, placa-mãe, memória e fonte com socket (ex.: AM4), tipo de memória (DDR4/DDR5) e potência (ex.: 650W).",
      );
    else if (!ruins.length)
      partes.push(
        `Pela verificação básica, **está tudo ok**:\n${avisos.map((a) => `- ${a.mensagem}`).join("\n")}`,
      );
    else
      partes.push(
        `Verificação básica ${d.sel.length ? "das peças marcadas" : "de todas as peças"}:\n${avisos.map((a) => `- **${ROTULO[a.nivel]}:** ${a.mensagem}`).join("\n")}`,
      );
    partes.push("Confirme sempre no site do fabricante.");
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
    return `Na página Notas você escreve até 3.000 caracteres, com contador e salvamento automático.${n.trim() ? `\nSua nota atual tem ${n.length} caracteres.` : "\nVocê ainda não tem nota salva."}`;
  },
  backup: () => {
    const u = ler(STORAGE_KEYS.ultimoBackup);
    return `Na página **Backup**, use Exportar JSON para salvar tudo num arquivo.${u ? `\nSeu último backup: ${new Date(u).toLocaleString("pt-BR")}.` : "\nVocê ainda não fez backup."}`;
  },
};

function respostaSocket(sk: string, d: Dados): string {
  const base: Record<string, string> = {
    AM4: "AM4 aceita Ryzen das séries 1000 a 5000 (ex.: Ryzen 5 5600, Ryzen 7 5700X) e usa memória DDR4.",
    AM5: "AM5 aceita Ryzen 7000, 8000 e 9000 e usa memória DDR5.",
    LGA1700: "LGA1700 aceita Intel Core de 12ª a 14ª geração; há placas DDR4 e DDR5.",
    LGA1851: "LGA1851 aceita Intel Core Ultra 200 e usa DDR5.",
    LGA1200: "LGA1200 aceita Intel Core de 10ª e 11ª geração, com DDR4.",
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
// Resposta final
// ------------------------------------------------------------
export interface RespostaAtlas {
  texto: string;
  opcoes?: string[];
}

const NAO_ENTENDI =
  "Ainda não tenho uma resposta cadastrada para essa pergunta. Sou um **assistente local**, não uma IA de conhecimento ilimitado. Posso falar do **seu orçamento** (total, peça mais cara, quanto falta, compatibilidade, garantia) e explicar **PDF, histórico, notas, backup, processador, placa-mãe, placa de vídeo, fonte, memória, armazenamento, gabinete e cuidados com o computador**. Tente uma destas:";

export function responderAtlas(text: string, topic = "Tudo", history: Turn[] = []): RespostaAtlas {
  const query = resolveSupportQuery(text, history);
  if (!query) return { texto: "Digite uma pergunta. Por exemplo:", opcoes: ATLAS_SUGESTOES };
  const palavras = query.split(" ");
  if (/\b(oi|ola|opa|bom dia|boa tarde|boa noite|e ai)\b/.test(query) && palavras.length < 6)
    return {
      texto:
        "Olá! Sou **Atlas**, assistente do PC Orçamento. Respondo sobre o seu orçamento (total, peça mais cara, quanto falta, compatibilidade) e dúvidas de montagem, PDF, backup e notas — tudo com regras locais, sem internet. Qual é sua dúvida?",
      opcoes: ATLAS_SUGESTOES,
    };
  if (/\b(obrigado|obrigada|valeu)\b/.test(query))
    return {
      texto: "Por nada! Se surgir outra dúvida sobre seu orçamento ou montagem, estou por aqui.",
    };
  if (/\b(criador|creditos|quem fez|quem criou|feito por)\b/.test(query))
    return {
      texto:
        "O site foi feito por **Pablo Santos**. Sou Atlas, um assistente local com respostas cadastradas no próprio site — sem API ou cobrança por pergunta.",
    };
  if (/\b(limpar|apagar|excluir)\b/.test(query) && /\b(chat|conversa|mensagens)\b/.test(query))
    return {
      texto:
        "Para apagar a conversa, clique no ícone de **lixeira** no topo deste chat e confirme. Isso limpa apenas as mensagens deste navegador, sem apagar seus orçamentos ou notas.",
    };

  const d = dados();
  const intencoes = detectarIntencoes(query).slice(0, 3);
  const partes = intencoes.map((id) => R[id](d, query));

  // Artigo da biblioteca (dúvidas de uso e de hardware)
  const article = findSupportArticle(query, topic);
  const artigoRepete =
    !!article &&
    ((intencoes.includes("compat") && /compatibilidade/.test(normalizar(article.q))) ||
      (intencoes.includes("backup") && /backup/.test(normalizar(article.q))) ||
      (intencoes.includes("notas") && /notas/.test(normalizar(article.q))));
  if (
    article &&
    !artigoRepete &&
    (!partes.length ||
      article.keywords.some((k) => {
        const nk = normalizar(k);
        return (
          nk.length >= 3 &&
          ![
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
          ].includes(nk) &&
          ` ${query} `.includes(` ${nk} `)
        );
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
