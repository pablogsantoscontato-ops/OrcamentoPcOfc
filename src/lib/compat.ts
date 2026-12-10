// ============================================================
// VERIFICAÇÃO DE COMPATIBILIDADE — regras locais e simples
// ------------------------------------------------------------
// Para editar as regras, mexa só no objeto REGRAS abaixo.
// Níveis: "atencao" (provável problema), "conferir" (faltam dados
// ou vale confirmar) e "ok".
// Nunca bloqueia nada e nunca afirma incompatibilidade sem dados.
// O campo manual "Compatível?" tem prioridade sobre as regras.
// ============================================================
import type { ComponenteLinha } from "./orcamento";
import { normalizar } from "./texto";
import { STORAGE_KEYS, ler, remover, salvar } from "./storage";

export type NivelCompat = "atencao" | "conferir" | "ok";
type Tipo = "cpu" | "placaMae" | "ram" | "fonte" | "cooler" | "gpu" | "armazenamento";

/**
 * Revisão da tabela de consumo (consumoCPU / consumoGPU).
 * Os valores em watts são fixos e envelhecem: a cada lançamento de processador ou
 * placa de vídeo, revise a tabela e atualize esta data.
 */
export const CONSUMO_REVISAO = {
  data: "2026-12-10",
  rotulo: "dezembro de 2026",
  curto: "dez/2026",
};
/** Aviso mostrado ao usuário sempre que a estimativa de consumo aparece. */
export const AVISO_CONSUMO = `Consumo estimado é aproximado: a tabela de watts do site foi revisada em ${CONSUMO_REVISAO.rotulo} e exige atualização periódica, então peças novas ou versões diferentes podem consumir mais. Confira o consumo oficial (TDP do processador e TBP/TGP da placa de vídeo) e a fonte recomendada no site do fabricante antes de comprar.`;
const SUFIXO_CONSUMO = ` Valor aproximado (tabela revisada em ${CONSUMO_REVISAO.curto}, exige atualização): confira o consumo oficial no site do fabricante.`;

export const REGRAS = {
  // Sockets reconhecidos (texto já normalizado: "AM-4" vira "am 4")
  sockets: [
    { id: "AM4", re: /\bam ?4\b/ },
    { id: "AM5", re: /\bam ?5\b/ },
    { id: "LGA1151", re: /\blga ?1151\b/ },
    { id: "LGA1200", re: /\blga ?1200\b/ },
    { id: "LGA1700", re: /\blga ?1700\b/ },
    { id: "LGA1851", re: /\blga ?1851\b/ },
  ],
  // Chipsets de placa-mãe → socket (palavra-chave no modelo, ex.: "ASUS TUF B550M")
  chipsets: [
    { id: "AM4", re: /\b(a320|b350|x370|b450|x470|a520|b550|x570)[a-z]?\b/ },
    { id: "AM5", re: /\b(a620|b650|x670|b840|b850|x870)[a-z]?\b/ },
    { id: "LGA1700", re: /\b(h610|b660|h670|z690|b760|h770|z790)[a-z]?\b/ },
    { id: "LGA1851", re: /\b(h810|b860|z890)[a-z]?\b/ },
    { id: "LGA1200", re: /\b(h410|b460|h470|z490|h510|b560|h570|z590)[a-z]?\b/ },
    {
      id: "LGA1151",
      re: /\b(h110|b150|h170|z170|b250|h270|z270|h310|b360|b365|h370|z370|z390)[a-z]?\b/,
    },
  ],
  // Memória que cada socket aceita
  memoriaPorSocket: {
    AM4: ["DDR4"],
    AM5: ["DDR5"],
    LGA1151: ["DDR4"],
    LGA1200: ["DDR4"],
    LGA1700: ["DDR4", "DDR5"],
    LGA1851: ["DDR5"],
  } as Record<string, string[]>,
  // Como reconhecer cada tipo de peça pela Categoria
  tipos: [
    { tipo: "placaMae", re: /\b(placa ?mae|motherboard|mobo|mainboard|pm|placa base)\b/ },
    {
      tipo: "cooler",
      re: /\b(cooler|water ?cooler|air ?cooler|watercooler|refrigeracao|dissipador)\b/,
    },
    { tipo: "gpu", re: /\b(placa de video|gpu|vga|geforce|radeon|rtx|gtx)\b/ },
    { tipo: "cpu", re: /\b(processador|cpu)\b/ },
    { tipo: "ram", re: /\b(memoria( ram)?|ram|pente|pentes|dimm|sodimm)\b/ },
    { tipo: "fonte", re: /\b(fonte|psu|fonte de alimentacao|power supply)\b/ },
    { tipo: "armazenamento", re: /\b(ssd|hd|hdd|nvme|m ?2|armazenamento)\b/ },
  ] as { tipo: Tipo; re: RegExp }[],
  // Consumo APROXIMADO em watts (ver CONSUMO_REVISAO). A primeira regra que bater vale.
  consumoCPU: [
    { re: /\bryzen ?9\b/, w: 170 },
    { re: /\bryzen ?7\b/, w: 105 },
    { re: /\bryzen ?5\b/, w: 88 },
    { re: /\bryzen ?3\b/, w: 65 },
    { re: /\b(core )?i ?9\b|\bultra ?9\b/, w: 250 },
    { re: /\b(core )?i ?7\b|\bultra ?7\b/, w: 200 },
    { re: /\b(core )?i ?5\b|\bultra ?5\b/, w: 150 },
    { re: /\b(core )?i ?3\b/, w: 89 },
  ],
  consumoGPU: [
    { re: /\b5090\b/, w: 575 },
    { re: /\b5080\b/, w: 360 },
    { re: /\b5070 ?ti\b/, w: 300 },
    { re: /\b5070\b/, w: 250 },
    { re: /\b5060 ?ti\b/, w: 180 },
    { re: /\b5060\b/, w: 145 },
    { re: /\b5050\b/, w: 130 },
    { re: /\b4090\b/, w: 450 },
    { re: /\b4080\b/, w: 320 },
    { re: /\b4070 ?ti\b/, w: 285 },
    { re: /\b4070\b/, w: 220 },
    { re: /\b4060 ?ti\b/, w: 165 },
    { re: /\b4060\b/, w: 115 },
    { re: /\b3090\b/, w: 350 },
    { re: /\b3080\b/, w: 320 },
    { re: /\b3070\b/, w: 220 },
    { re: /\b3060 ?ti\b/, w: 200 },
    { re: /\b3060\b/, w: 170 },
    { re: /\b3050\b/, w: 130 },
    { re: /\b16[56]0\b/, w: 100 },
    { re: /\b9070\b/, w: 304 },
    { re: /\b9060\b/, w: 160 },
    { re: /\b7900\b/, w: 315 },
    { re: /\b7800\b/, w: 263 },
    { re: /\b7700\b/, w: 245 },
    { re: /\b7600\b/, w: 165 },
    { re: /\b6950\b/, w: 335 },
    { re: /\b69[05]0\b/, w: 300 },
    { re: /\b6800\b/, w: 250 },
    { re: /\b6700\b/, w: 230 },
    { re: /\b6650\b/, w: 180 },
    { re: /\b6600\b/, w: 132 },
    { re: /\b6500\b/, w: 107 },
    { re: /\bb770\b/, w: 225 },
    { re: /\barc\b|\bb5[78]0\b/, w: 190 },
  ],
  consumoBaseSistema: 80, // placa-mãe, SSD, ventoinhas etc.
  limiteFonte: 0.8, // avisa acima de 80% da potência informada
};

export interface AvisoCompat {
  nivel: NivelCompat;
  titulo: string;
  mensagem: string;
  ids: number[];
  pecas: string[];
}

type LinhaCompat = Pick<
  ComponenteLinha,
  "id" | "categoria" | "marca" | "modelo" | "compatibilidade" | "compativel" | "quantidade"
>;

export const ROTULO: Record<NivelCompat, string> = {
  atencao: "Atenção",
  conferir: "Conferir",
  ok: "Ok",
};
const ORDEM: Record<NivelCompat, number> = { atencao: 0, conferir: 1, ok: 2 };

function textoDe(l: LinhaCompat): string {
  return normalizar(
    [l.categoria, l.marca, l.modelo, l.compatibilidade]
      .map((x) => (typeof x === "string" ? x.slice(0, 300) : ""))
      .join(" "),
  );
}

function nomePeca(l: LinhaCompat): string {
  const n = [l.marca, l.modelo].filter(Boolean).join(" ").trim();
  return n || l.categoria || "peça sem nome";
}

function tipoDe(l: LinhaCompat): Tipo | null {
  const cat = normalizar(l.categoria);
  for (const t of REGRAS.tipos) if (t.re.test(cat)) return t.tipo;
  // Sem categoria clara: tenta pelo modelo (só CPU/GPU óbvias)
  const mod = normalizar(l.modelo);
  if (/\bryzen\b|\bcore ?i ?[3579]\b|\bcore ultra\b/.test(mod)) return "cpu";
  if (/\b(rtx|gtx|radeon|rx ?\d{4})\b/.test(mod)) return "gpu";
  if (REGRAS.chipsets.some((c) => c.re.test(mod))) return "placaMae";
  if (/\bddr ?[345]\b/.test(mod)) return "ram";
  if (/\b\d{3,4} ?w\b/.test(mod)) return "fonte";
  return null;
}

function socketsNoTexto(t: string): string[] {
  return REGRAS.sockets.filter((s) => s.re.test(t)).map((s) => s.id);
}

/** Socket pelo chipset escrito no modelo da placa-mãe (ex.: "B550M" → AM4). */
export function socketPorChipset(t: string): string | null {
  return REGRAS.chipsets.find((c) => c.re.test(t))?.id ?? null;
}

/** Deduz o socket pelo modelo do processador (ex.: "Ryzen 7 5700X" → AM4). */
export function socketPorModeloCPU(t: string): string | null {
  let m = /\bryzen ?[3579] ?(?:pro ?)?(\d)(\d{3})/.exec(t);
  if (m) {
    const serie = parseInt(m[1] ?? "0", 10);
    if (serie >= 1 && serie <= 5) return "AM4";
    // 7000, 8000G/8000F e 9000 (inclusive X3D) usam AM5
    if (serie >= 7 && serie <= 9) return "AM5";
  }
  m = /\bi ?[3579] ?(\d{4,5})[a-z]*\b/.exec(t);
  if (m) {
    const num = m[1] ?? "";
    const ger = num.length === 5 ? parseInt(num.slice(0, 2), 10) : parseInt(num.slice(0, 1), 10);
    if (ger >= 12 && ger <= 14) return "LGA1700";
    if (ger === 10 || ger === 11) return "LGA1200";
    if (num.length === 4 && ger >= 6 && ger <= 9) return "LGA1151";
  }
  if (/\bultra ?[579] ?2\d{2}[a-z]*\b/.test(t)) return "LGA1851";
  // Core 3/5/7 série 100 (ex.: "Core 5 120F"), sem "Ultra", usa LGA1700
  if (/\bcore ?[357] ?1\d{2}[a-z]*\b/.test(t)) return "LGA1700";
  return null;
}

function memoriaNoTexto(t: string): string | null {
  const m = /\bddr ?([345])\b/.exec(t);
  return m ? `DDR${m[1]}` : null;
}

/** Deduz DDR4/DDR5 pela frequência (ex.: "3200MHz" → DDR4, "6000MHz" → DDR5). */
export function memoriaPorFrequencia(t: string): string | null {
  const m = /\b(\d{4}) ?(mhz|mt s)\b/.exec(t);
  if (!m) return null;
  const f = parseInt(m[1] ?? "0", 10);
  if (f >= 4800 && f <= 9600) return "DDR5";
  if (f >= 2133 && f <= 4400) return "DDR4";
  return null;
}

function consumo(t: string, tabela: { re: RegExp; w: number }[]): number {
  for (const r of tabela) if (r.re.test(t)) return r.w;
  return 0;
}

function wattsFonte(t: string): number {
  const m = /\b(\d{3,4}) ?w\b/.exec(t) || /\b(\d{3,4}) ?watts?\b/.exec(t);
  if (!m) return 0;
  const w = parseInt(m[1] ?? "0", 10);
  return w >= 200 && w <= 3000 ? w : 0;
}

/** Analisa as peças e devolve a lista de avisos. Nunca lança erro. */
export function analisarCompat(linhas: readonly LinhaCompat[] | unknown): AvisoCompat[] {
  const avisos: AvisoCompat[] = [];
  try {
    const pecas = (Array.isArray(linhas) ? linhas : []).filter(
      (l): l is LinhaCompat => !!l && typeof l === "object",
    );
    const grupos: Record<Tipo, { l: LinhaCompat; t: string }[]> = {
      cpu: [],
      placaMae: [],
      ram: [],
      fonte: [],
      cooler: [],
      gpu: [],
      armazenamento: [],
    };
    for (const l of pecas) {
      const tipo = tipoDe(l);
      if (tipo) grupos[tipo].push({ l, t: textoDe(l) });
    }

    const add = (
      nivelInicial: NivelCompat,
      titulo: string,
      msg: string,
      envolvidas: (LinhaCompat | undefined)[],
    ) => {
      const lista = envolvidas.filter((p): p is LinhaCompat => !!p);
      let nivel = nivelInicial;
      let mensagem = msg;
      // O campo "Compatível?" manual tem prioridade
      if (nivel !== "ok" && lista.some((p) => p.compativel === "Sim")) {
        nivel = "ok";
        mensagem += " (Você marcou como compatível manualmente.)";
      }
      avisos.push({
        nivel,
        titulo,
        mensagem,
        ids: lista.map((p) => p.id),
        pecas: lista.map(nomePeca),
      });
    };

    const cpu = grupos.cpu[0];
    const mobo = grupos.placaMae[0];
    const socketCPU = cpu ? socketsNoTexto(cpu.t)[0] || socketPorModeloCPU(cpu.t) : null;
    const socketMobo = mobo ? socketsNoTexto(mobo.t)[0] || socketPorChipset(mobo.t) : null;

    // 1) Socket processador × placa-mãe
    if (cpu && !mobo) {
      add(
        "conferir",
        "Socket",
        `Cadastre a placa-mãe para verificar o socket${socketCPU ? ` (o processador usa ${socketCPU}).` : "."}`,
        [cpu.l],
      );
    } else if (cpu && mobo) {
      if (socketCPU && socketMobo) {
        if (socketCPU !== socketMobo)
          add(
            "atencao",
            "Socket",
            `O processador usa ${socketCPU}, mas a placa-mãe informada é ${socketMobo}.`,
            [cpu.l, mobo.l],
          );
        else add("ok", "Socket", `Processador e placa-mãe usam ${socketCPU}.`, [cpu.l, mobo.l]);
      } else if (!socketCPU) {
        add(
          "conferir",
          "Socket",
          "Não deu para identificar o socket do processador. Informe-o em Compatibilidade (ex.: AM4, LGA1700).",
          [cpu.l],
        );
      } else {
        add(
          "conferir",
          "Socket",
          `Informe o socket da placa-mãe em Compatibilidade (o processador usa ${socketCPU}).`,
          [mobo.l],
        );
      }
    } else if (!cpu && mobo && socketMobo) {
      add(
        "conferir",
        "Socket",
        `Cadastre o processador para verificar o socket ${socketMobo} da placa-mãe.`,
        [mobo.l],
      );
    }

    // 2) Tipo de memória
    const ram = grupos.ram[0];
    if (ram) {
      const memRam = memoriaNoTexto(ram.t) || memoriaPorFrequencia(ram.t);
      // Placa-mãe sem DDR escrito: plataformas só-DDR5 ou só-DDR4 dão a resposta
      const soUmTipo = socketMobo ? REGRAS.memoriaPorSocket[socketMobo] : undefined;
      const memMobo = mobo
        ? memoriaNoTexto(mobo.t) || (soUmTipo?.length === 1 ? (soUmTipo[0] ?? null) : null)
        : null;
      const aceitas = socketCPU ? REGRAS.memoriaPorSocket[socketCPU] : undefined;
      if (memRam && memMobo) {
        if (memRam !== memMobo)
          add(
            "atencao",
            "Memória",
            `A memória é ${memRam}, mas a placa-mãe informada usa ${memMobo}.`,
            [ram.l, mobo?.l],
          );
        else add("ok", "Memória", `Memória e placa-mãe usam ${memRam}.`, [ram.l, mobo?.l]);
      } else if (memRam && aceitas && !mobo) {
        if (!aceitas.includes(memRam))
          add(
            "atencao",
            "Memória",
            `Plataformas ${socketCPU} usam ${aceitas.join("/")}, mas a memória informada é ${memRam}.`,
            [ram.l, cpu?.l],
          );
      } else if (memRam && mobo && !memMobo) {
        add(
          "conferir",
          "Memória",
          `Informe o tipo de memória da placa-mãe (DDR4 ou DDR5) para comparar com a ${memRam}.`,
          [mobo.l],
        );
      } else if (!memRam) {
        add("conferir", "Memória", "Informe o tipo da memória (DDR4 ou DDR5) em Compatibilidade.", [
          ram.l,
        ]);
      }
      // socket do processador × memória (mesmo com placa-mãe)
      if (memRam && socketCPU && mobo && aceitas && !aceitas.includes(memRam)) {
        add(
          "atencao",
          "Memória",
          `Processadores ${socketCPU} usam ${aceitas.join("/")}, mas a memória é ${memRam}.`,
          [ram.l, cpu?.l],
        );
      }
    }

    // 3) Fonte (consumo estimado)
    const fonte = grupos.fonte[0];
    const estimado =
      REGRAS.consumoBaseSistema +
      grupos.cpu.reduce((s, p) => s + consumo(p.t, REGRAS.consumoCPU), 0) +
      grupos.gpu.reduce(
        (s, p) => s + consumo(p.t, REGRAS.consumoGPU) * (Math.floor(Number(p.l.quantidade)) || 1),
        0,
      );
    if (fonte) {
      const w = wattsFonte(fonte.t);
      if (!w) {
        add(
          "conferir",
          "Fonte",
          "Informe a potência da fonte (ex.: 650W) para estimar se ela aguenta o conjunto.",
          [fonte.l],
        );
      } else if (estimado > REGRAS.consumoBaseSistema) {
        const uso = estimado / w;
        const pct = Math.round(uso * 100);
        if (uso > 1)
          add(
            "atencao",
            "Fonte",
            `Consumo estimado de ~${estimado}W passa da potência da fonte (${w}W).${SUFIXO_CONSUMO}`,
            [fonte.l],
          );
        else if (uso > REGRAS.limiteFonte)
          add(
            "conferir",
            "Fonte",
            `Consumo estimado de ~${estimado}W usa ${pct}% da fonte de ${w}W. Confira se há folga suficiente.${SUFIXO_CONSUMO}`,
            [fonte.l],
          );
        else
          add(
            "ok",
            "Fonte",
            `Consumo estimado de ~${estimado}W para uma fonte de ${w}W (${pct}%).${SUFIXO_CONSUMO}`,
            [fonte.l],
          );
      }
    } else if (grupos.gpu.length && grupos.cpu.length) {
      add(
        "conferir",
        "Fonte",
        `Cadastre a fonte para conferir a potência (consumo estimado ~${estimado}W).${SUFIXO_CONSUMO}`,
        [],
      );
    }

    // 4) Cooler citando socket diferente do processador
    for (const c of grupos.cooler) {
      const sk = socketsNoTexto(c.t);
      if (sk.length && socketCPU && !sk.includes(socketCPU)) {
        add(
          "conferir",
          "Cooler",
          `O cooler cita ${sk.join("/")}, mas o processador usa ${socketCPU}. Confira se o cooler tem suporte a ${socketCPU}.`,
          [c.l, cpu?.l],
        );
      }
    }

    // 5) M.2 — só se a placa-mãe disser explicitamente que não suporta
    if (mobo && /\b(sem|nao suporta|nao tem|sem suporte a?) ?(slot )?(m ?2|nvme)\b/.test(mobo.t)) {
      const m2 = grupos.armazenamento.find((s) => /\b(m ?2|nvme)\b/.test(s.t));
      if (m2)
        add(
          "atencao",
          "M.2",
          "A placa-mãe informa que não suporta M.2, mas há um SSD M.2/NVMe na lista.",
          [m2.l, mobo.l],
        );
    }

    // 6) Marcado manualmente como "Não"
    for (const l of pecas) {
      if (l.compativel === "Não")
        add("atencao", "Marcação manual", "Você marcou esta peça como não compatível.", [l]);
    }
  } catch {
    // As regras nunca travam o site
    return avisos;
  }
  return avisos;
}

export function ordenarAvisos(avisos: AvisoCompat[]): AvisoCompat[] {
  return [...avisos].sort((a, b) => ORDEM[a.nivel] - ORDEM[b.nivel]);
}

/** Pior aviso de cada peça (para o ícone na tabela). */
export function avisosPorPeca(
  avisos: AvisoCompat[],
): Record<number, { nivel: NivelCompat; textos: string[] }> {
  const mapa: Record<number, { nivel: NivelCompat; textos: string[] }> = {};
  for (const a of avisos) {
    for (const id of a.ids) {
      const atual = mapa[id];
      if (!atual || ORDEM[a.nivel] < ORDEM[atual.nivel])
        mapa[id] = { nivel: a.nivel, textos: [a.mensagem] };
      else if (atual.nivel === a.nivel) atual.textos.push(a.mensagem);
    }
  }
  return mapa;
}

export function avisosOcultos(): boolean {
  return ler(STORAGE_KEYS.ocultarAvisos) === "1";
}

export function definirAvisosOcultos(sim: boolean): void {
  if (sim) salvar(STORAGE_KEYS.ocultarAvisos, "1");
  else remover(STORAGE_KEYS.ocultarAvisos);
}
