// Onde ficam os dados do site.
// - Com conta: tudo fica salvo na conta (Supabase) e aparece em qualquer aparelho.
// - Sem conta: o orçamento em edição vale só enquanto esta aba estiver aberta (sessionStorage);
//   histórico e notas pedem login. Nada de dados fica guardado de vez no navegador.
// - Só a preferência de tema (claro/escuro) e o "crachá" de login ficam no navegador.
// As páginas usam ler/salvar como antes; esta camada guarda na memória e envia para a conta.

import * as SB from "./supabase";

export const STORAGE_KEYS = {
  linhas: "orcamento_pc_linhas",
  atual: "orcamento_pc_atual",
  historico: "orcamento_pc_historico",
  notas: "orcamento_pc_notas",
  notasData: "orcamento_pc_notas_data",
  config: "orcamento_pc_config",
  contatos: "orcamento_pc_contatos",
  chat: "orcamento_pc_support_chat",
  ocultarAvisos: "orcamento_pc_ocultar_avisos",
  formato: "orcamento_pc_formato_export",
  atlasNome: "orcamento_pc_atlas_nome",
  theme: "theme",
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export const EVENTO_ERRO_ARMAZENAMENTO = "pco:erro-armazenamento";
export const EVENTO_DADOS_ALTERADOS = "pco:dados-alterados";
/** Mudou o login ou o estado do salvamento na conta. */
export const EVENTO_CONTA = "pco:conta";
/** Visitante (sem conta) mudou algo que só vive nesta aba. */
export const EVENTO_RASCUNHO = "pco:rascunho";

/** Chave do site → chave na tabela "dados" da conta. O histórico vai para a tabela "orcamentos". */
const NA_CONTA: Record<string, string> = {
  [STORAGE_KEYS.linhas]: "linhas",
  [STORAGE_KEYS.atual]: "atual",
  [STORAGE_KEYS.notas]: "notas",
  [STORAGE_KEYS.notasData]: "notas_data",
  [STORAGE_KEYS.config]: "config",
  [STORAGE_KEYS.chat]: "chat",
  [STORAGE_KEYS.ocultarAvisos]: "ocultar_avisos",
  [STORAGE_KEYS.formato]: "formato_exportacao",
  [STORAGE_KEYS.atlasNome]: "atlas_nome",
};
const DA_CONTA: Record<string, string> = Object.fromEntries(
  Object.entries(NA_CONTA).map(([a, b]) => [b, a]),
);

/** Sem conta, estas valem enquanto a aba estiver aberta. Histórico e notas pedem login. */
const NA_ABA = new Set<string>([
  STORAGE_KEYS.linhas,
  STORAGE_KEYS.atual,
  STORAGE_KEYS.config,
  STORAGE_KEYS.chat,
  STORAGE_KEYS.ocultarAvisos,
  STORAGE_KEYS.formato,
  STORAGE_KEYS.atlasNome,
]);

/** Dados de versões antigas do site, que ficavam guardados de vez no navegador. */
const ANTIGAS = [...Object.keys(NA_CONTA), STORAGE_KEYS.historico, STORAGE_KEYS.contatos];

const LIMITE_VALOR = 300_000;

export type StatusConta = "visitante" | "carregando" | "salvando" | "salvo" | "offline" | "erro";
export interface EstadoConta {
  usuario: SB.Usuario | null;
  status: StatusConta;
  erro: string;
  /** quantos orçamentos antigos deste navegador entraram na conta no último login */
  importados: number;
}

const mem = new Map<string, string>();
let estado: EstadoConta = { usuario: null, status: "visitante", erro: "", importados: 0 };
let carregado = false; // dados da conta já chegaram (antes disso nada é enviado)
const sujos = new Set<string>();
const ultimoDados = new Map<string, string>(); // o que a conta já tem (evita reenviar igual)
const ultimoHistorico = new Map<number, string>();
let tEnviar: ReturnType<typeof setTimeout> | null = null;
let tTentar: ReturnType<typeof setTimeout> | null = null;
let ultimaConferencia = Date.now();

export const estadoConta = (): EstadoConta => estado;
export const logado = (): boolean => !!estado.usuario;

function mudar(parcial: Partial<EstadoConta>) {
  estado = { ...estado, ...parcial };
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(EVENTO_CONTA));
}

function avisarErro(mensagem: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(EVENTO_ERRO_ARMAZENAMENTO, { detail: mensagem }));
}

/** Avisa as páginas abertas que os dados mudaram (ex.: chegaram da conta). */
export function avisarDadosAlterados(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(EVENTO_DADOS_ALTERADOS));
}

/* ---------- navegador (só tema, sessão da aba e dados antigos) ---------- */

function lerLocal(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function lerAba(k: string): string | null {
  try {
    return sessionStorage.getItem(k);
  } catch {
    return null;
  }
}
function gravarAba(k: string, v: string | null) {
  try {
    if (v === null) sessionStorage.removeItem(k);
    else sessionStorage.setItem(k, v);
  } catch {
    /* aba sem armazenamento: fica só na memória */
  }
}
function limparAba() {
  NA_ABA.forEach((k) => gravarAba(k, null));
}

export function storageDisponivel(): boolean {
  return true; // os dados ficam na memória e na conta; o navegador não é obrigatório
}

/* ---------- leitura e escrita (mesma interface de antes) ---------- */

export function ler(chave: string): string | null {
  if (chave === STORAGE_KEYS.theme) return lerLocal(chave);
  return mem.get(chave) ?? null;
}

export function lerJSON<T>(chave: string, padrao: T): T {
  const bruto = ler(chave);
  if (bruto === null) return padrao;
  try {
    return JSON.parse(bruto) as T;
  } catch {
    return padrao;
  }
}

export function salvar(chave: string, valor: string): boolean {
  if (chave === STORAGE_KEYS.theme) {
    try {
      localStorage.setItem(chave, valor);
      return true;
    } catch {
      return false;
    }
  }
  if (valor.length > LIMITE_VALOR) {
    avisarErro(
      "Este conteúdo é grande demais para salvar. Apague itens antigos do histórico ou das notas.",
    );
    return false;
  }
  if (mem.get(chave) === valor) return true;
  mem.set(chave, valor);
  if (estado.usuario) marcar(chave);
  else {
    if (NA_ABA.has(chave)) gravarAba(chave, valor);
    avisarRascunho();
  }
  return true;
}

export function salvarJSON(chave: string, valor: unknown): boolean {
  return salvar(chave, JSON.stringify(valor));
}

export function remover(chave: string): void {
  if (chave === STORAGE_KEYS.theme) {
    try {
      localStorage.removeItem(chave);
    } catch {
      /* ignora */
    }
    return;
  }
  if (!mem.has(chave)) return;
  mem.delete(chave);
  if (estado.usuario) marcar(chave);
  else {
    if (NA_ABA.has(chave)) gravarAba(chave, null);
    avisarRascunho();
  }
}

function avisarRascunho() {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(EVENTO_RASCUNHO));
}

/** Para a conversa do Atlas (que recebe um "Storage"): mesma memória/conta do resto. */
export const armazenamentoSite: Pick<Storage, "getItem" | "setItem" | "removeItem"> = {
  getItem: (k) => ler(k),
  setItem: (k, v) => {
    salvar(k, v);
  },
  removeItem: (k) => remover(k),
};

/** Só para os testes: começa do zero. */
export function limparMemoria(): void {
  mem.clear();
  sujos.clear();
}

export interface ConfigApp {
  orcamentoMaximo: number;
}

export function lerConfig(): ConfigApp {
  const c = lerJSON<Partial<ConfigApp>>(STORAGE_KEYS.config, {});
  const n = Number(c?.orcamentoMaximo);
  return { orcamentoMaximo: Number.isFinite(n) && n > 0 ? n : 0 };
}

export function salvarConfig(c: ConfigApp): boolean {
  return salvarJSON(STORAGE_KEYS.config, c);
}

/* ---------- envio para a conta ---------- */

function marcar(chave: string) {
  if (!NA_CONTA[chave] && chave !== STORAGE_KEYS.historico) return;
  sujos.add(chave);
  if (!carregado) return;
  if (tEnviar) clearTimeout(tEnviar);
  tEnviar = setTimeout(() => void enviar(), 700);
}

interface ItemHistorico {
  id?: number;
  total?: number;
  data?: string;
  timestamp?: number;
}

function historicoNaMemoria(): ItemHistorico[] {
  const h = lerJSON<unknown>(STORAGE_KEYS.historico, []);
  return Array.isArray(h) ? (h.filter((x) => x && typeof x === "object") as ItemHistorico[]) : [];
}

let enviando: Promise<void> | null = null;
/** Envia o que mudou. Se cair a internet, tenta de novo sozinho. */
export async function enviar(): Promise<void> {
  if (tEnviar) clearTimeout(tEnviar);
  if (!estado.usuario || !carregado || !sujos.size) return;
  if (enviando) {
    await enviando;
    if (!sujos.size) return;
  }
  const lote = [...sujos];
  sujos.clear();
  mudar({ status: "salvando" });
  enviando = (async () => {
    try {
      const gravar: SB.LinhaDado[] = [];
      const apagar: string[] = [];
      for (const k of lote) {
        if (k === STORAGE_KEYS.historico) continue;
        const ck = NA_CONTA[k];
        if (!ck) continue;
        const v = mem.get(k);
        if (v === undefined) {
          if (ultimoDados.has(ck)) apagar.push(ck);
        } else if (ultimoDados.get(ck) !== v) gravar.push({ chave: ck, valor: v });
      }
      if (gravar.length) await SB.gravarDados(gravar);
      if (apagar.length) await SB.apagarDados(apagar);
      gravar.forEach((g) => ultimoDados.set(g.chave, g.valor));
      apagar.forEach((c) => ultimoDados.delete(c));

      if (lote.includes(STORAGE_KEYS.historico)) {
        const lista = historicoNaMemoria();
        const agora = new Map<number, string>();
        const mudaram: SB.LinhaOrcamento[] = [];
        for (const item of lista) {
          const id = Number(item.id);
          if (!Number.isSafeInteger(id) || id <= 0) continue;
          const json = JSON.stringify(item);
          agora.set(id, json);
          if (ultimoHistorico.get(id) !== json) {
            const criado = new Date(item.data || item.timestamp || Date.now());
            mudaram.push({
              id,
              dados: item,
              total: Math.max(0, Math.min(99_999_999, Number(item.total) || 0)),
              criado_em: Number.isNaN(criado.getTime())
                ? new Date().toISOString()
                : criado.toISOString(),
            });
          }
        }
        const tirar = [...ultimoHistorico.keys()].filter((id) => !agora.has(id));
        await SB.gravarOrcamentos(mudaram);
        await SB.apagarOrcamentos(tirar);
        mudaram.forEach((o) => ultimoHistorico.set(o.id, agora.get(o.id) ?? ""));
        tirar.forEach((id) => ultimoHistorico.delete(id));
      }
      mudar({ status: sujos.size ? "salvando" : "salvo", erro: "" });
      if (sujos.size) tEnviar = setTimeout(() => void enviar(), 700);
    } catch (e) {
      lote.forEach((k) => sujos.add(k)); // tenta de novo depois
      const sessaoCaiu = e instanceof SB.ErroSupabase && e.status === 401;
      if (sessaoCaiu) {
        await sairLocal();
        mudar({ erro: "Sua sessão expirou. Entre de novo para continuar salvando." });
        return;
      }
      const semRede = !navigator.onLine || /fetch|network/i.test(String((e as Error)?.message));
      mudar({ status: semRede ? "offline" : "erro", erro: SB.traduzirErro(e) });
      if (tTentar) clearTimeout(tTentar);
      tTentar = setTimeout(() => void enviar(), 10_000);
    }
  })();
  try {
    await enviando;
  } finally {
    enviando = null;
  }
}

/* ---------- chegada dos dados da conta ---------- */

/** Baixa tudo da conta para a memória. Junta o que a pessoa fez sem conta e os dados antigos do navegador. */
async function carregarDaConta(): Promise<void> {
  carregado = false;
  mudar({ status: "carregando", erro: "" });
  const [dados, orcs] = await Promise.all([SB.baixarDados(), SB.baixarOrcamentos()]);

  // o que estava na aba (sem conta) e o que era das versões antigas do site
  const daAba = new Map<string, string>();
  NA_ABA.forEach((k) => {
    const v = lerAba(k);
    if (v !== null) daAba.set(k, v);
  });
  const antigos = new Map<string, string>();
  ANTIGAS.forEach((k) => {
    const v = lerLocal(k);
    if (v !== null) antigos.set(k, v);
  });

  mem.clear();
  sujos.clear();
  ultimoDados.clear();
  ultimoHistorico.clear();
  for (const d of dados) {
    const k = DA_CONTA[d.chave];
    if (!k) continue;
    mem.set(k, d.valor);
    ultimoDados.set(d.chave, d.valor);
  }
  const historico = orcs.map((o) => {
    const item = {
      ...(o.dados && typeof o.dados === "object" ? (o.dados as object) : {}),
      id: Number(o.id),
    };
    ultimoHistorico.set(Number(o.id), JSON.stringify(item));
    return item;
  });

  // Rascunho feito sem conta: entra se a conta ainda não tiver aquele dado
  for (const [k, v] of daAba) {
    if (!mem.has(k)) {
      mem.set(k, v);
      sujos.add(k);
    }
  }
  // Dados antigos deste navegador: vão para a conta e saem do navegador
  let importados = 0;
  for (const [k, v] of antigos) {
    if (k === STORAGE_KEYS.historico) {
      let lista: unknown;
      try {
        lista = JSON.parse(v);
      } catch {
        lista = [];
      }
      if (!Array.isArray(lista)) continue;
      const ids = new Set(historico.map((h) => h.id));
      let maior = Math.max(Date.now(), ...ids);
      for (const it of lista) {
        if (!it || typeof it !== "object") continue;
        let id = Number((it as ItemHistorico).id);
        if (!Number.isSafeInteger(id) || id <= 0 || ids.has(id)) id = ++maior;
        ids.add(id);
        historico.push({ ...(it as object), id });
        importados++;
      }
      if (importados) sujos.add(STORAGE_KEYS.historico);
    } else if (NA_CONTA[k] && !mem.has(k)) {
      mem.set(k, v);
      sujos.add(k);
    }
  }
  historico.sort((a, b) => {
    const t = (x: ItemHistorico) => new Date(x.data || x.timestamp || 0).getTime() || 0;
    return t(b as ItemHistorico) - t(a as ItemHistorico);
  });
  if (historico.length || orcs.length) mem.set(STORAGE_KEYS.historico, JSON.stringify(historico));

  ANTIGAS.forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      /* ignora */
    }
  });
  limparAba();
  carregado = true;
  mudar({ status: "salvo", importados });
  avisarDadosAlterados();
  if (sujos.size) await enviar();
}

/** Visitante: mostra o rascunho desta aba e, se houver, os dados antigos do navegador (até entrar na conta). */
function carregarVisitante() {
  mem.clear();
  sujos.clear();
  carregado = false;
  ANTIGAS.forEach((k) => {
    const v = lerLocal(k);
    if (v !== null) mem.set(k, v);
  });
  NA_ABA.forEach((k) => {
    const v = lerAba(k);
    if (v !== null) mem.set(k, v);
  });
}

/** Há dados de versões antigas guardados só neste navegador? */
export function temDadosAntigos(): boolean {
  return ANTIGAS.some((k) => lerLocal(k) !== null);
}
/** Apaga os dados antigos deste navegador (para quem não quer criar conta). */
export function apagarDadosAntigos(): void {
  ANTIGAS.forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      /* ignora */
    }
  });
  carregarVisitante();
  mudar({});
  avisarDadosAlterados();
}

/* ---------- conta ---------- */

/** Ao abrir o site (antes de mostrar as páginas). */
export async function iniciarArmazenamento(): Promise<{
  tipo: string | null;
  erro: string | null;
}> {
  carregarVisitante();
  let r: { tipo: string | null; erro: string | null } = { tipo: null, erro: null };
  try {
    r = await SB.iniciarSessao();
  } catch (e) {
    r = { tipo: null, erro: SB.traduzirErro(e) };
  }
  const u = SB.usuarioAtual();
  if (u) {
    mudar({ usuario: u });
    try {
      await carregarDaConta();
    } catch (e) {
      // sem internet: não envia nada até conseguir carregar (para não sobrescrever a conta)
      mudar({ status: "offline", erro: SB.traduzirErro(e) });
      const tentar = () => {
        if (!estado.usuario || carregado) return;
        carregarDaConta().catch((err: unknown) =>
          mudar({ status: "offline", erro: SB.traduzirErro(err) }),
        );
      };
      window.addEventListener("online", tentar);
      setTimeout(tentar, 15_000);
    }
  } else mudar({ usuario: null, status: "visitante" });

  if (typeof window !== "undefined") {
    // fechando ou trocando de aba: envia na hora o que faltar
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") void enviar();
      else if (
        estado.usuario &&
        carregado &&
        !sujos.size &&
        Date.now() - ultimaConferencia > 60_000
      ) {
        ultimaConferencia = Date.now();
        // voltou para a aba: confere se mudou algo em outro aparelho
        carregarDaConta().catch(() => mudar({ status: "salvo" }));
      }
    });
    window.addEventListener("online", () => void enviar());
  }
  return r;
}
export async function entrarConta(email: string, senha: string): Promise<void> {
  const u = await SB.entrar(email, senha);
  mudar({ usuario: u, importados: 0 });
  await carregarDaConta();
}

/** true = já entrou; false = precisa confirmar o e-mail. */
export async function cadastrarConta(email: string, senha: string, nome: string): Promise<boolean> {
  const entrou = await SB.cadastrar(email, senha, nome);
  if (entrou) {
    const u = SB.usuarioAtual();
    mudar({ usuario: u, importados: 0 });
    await carregarDaConta();
  }
  return entrou;
}

async function sairLocal() {
  if (tEnviar) clearTimeout(tEnviar);
  if (tTentar) clearTimeout(tTentar);
  carregado = false;
  sujos.clear();
  ultimoDados.clear();
  ultimoHistorico.clear();
  mem.clear();
  limparAba();
  mudar({ usuario: null, status: "visitante", importados: 0 });
  avisarDadosAlterados();
}

export async function sairConta(): Promise<void> {
  await enviar().catch(() => {});
  await SB.sair();
  await sairLocal();
}

export async function excluirConta(): Promise<void> {
  await SB.excluirConta();
  await sairLocal();
}

export { esqueciSenha, trocarSenha, traduzirErro } from "./supabase";
